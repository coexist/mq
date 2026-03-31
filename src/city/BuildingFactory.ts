import { Scene, Mesh, MeshBuilder, PBRMaterial, Color3, Vector3, DynamicTexture, StandardMaterial, PointLight, Texture, VertexBuffer } from "@babylonjs/core";
import { BuildingLayoutData } from "../data/LayoutTypes";

interface FireEffectState {
    targetMesh: Mesh;
    rootMesh: Mesh;
    flameMeshes: Mesh[];
    coreMeshes: Mesh[];
    glowMesh: Mesh | null;
    smokeMeshes: Mesh[];
    light: PointLight;
}

export class BuildingFactory {
    private readonly WINDOW_TILE_DENSITY = 1.7;
    // Shared PBR material configuration cache
    private materials = new Map<string, PBRMaterial>();
    private facadeTextures = new Map<string, DynamicTexture>();
    private trackedBuildings = new Set<Mesh>();
    private fireMaterial: StandardMaterial | null = null;
    private fireCoreMaterial: StandardMaterial | null = null;
    private fireGlowMaterial: StandardMaterial | null = null;
    private smokeMaterial: StandardMaterial | null = null;
    private activeFireEffects = new Map<string, FireEffectState>();
    private lastFireTickAt = 0;
    private readonly FIRE_TICK_INTERVAL_MS = 50;

    constructor(private scene: Scene) {
        this.scene.onBeforeRenderObservable.add(() => this.tickWarningFires());
    }

    public createBuilding(data: BuildingLayoutData): Mesh {
        // Capacity directly drives building height.
        // Typical capacities like 5000 and 10000 should read clearly, with room
        // for a few unusually large queues to stand out.
        const minHeight = 4;
        const maxHeight = 90;
        const height = Math.max(minHeight, Math.min(maxHeight, data.capacity / 1000));
        
        // Footprint variation based on hash of name
        // Mathematically restricted to a maximum 3x3 boundary so it guarantees massive daylight
        // margins away from the surrounding 6x6 painted street lanes
        const hash = data.queueName.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
        const width = 2 + (Math.abs(hash) % 2);
        const depthParam = 2 + ((Math.abs(hash) >> 1) % 2);

        const building = MeshBuilder.CreateBox(data.queueName, {
            width: width,
            depth: depthParam,
            height: height
        }, this.scene);

        // Position it such that its base is at ground level
        building.position = new Vector3(data.position.x, data.position.y + (height / 2), data.position.z);

        building.metadata = {
            type: "queue",
            name: data.queueName,
            capacity: data.capacity,
            depth: data.depth,
            age: data.age,
            parentQm: data.parentQm,
            footprintWidth: width,
            footprintDepth: depthParam,
            buildingHeight: height
        };

        this.applyDataVisuals(building, data);
        this.trackedBuildings.add(building);
        this.syncWarningFires(this.getTrackedBuildings());

        return building;
    }

    public updateBuilding(mesh: Mesh, data: BuildingLayoutData): void {
        mesh.metadata = {
            type: "queue",
            name: data.queueName,
            capacity: data.capacity,
            depth: data.depth,
            age: data.age,
            parentQm: data.parentQm,
            footprintWidth: mesh.metadata?.footprintWidth,
            footprintDepth: mesh.metadata?.footprintDepth,
            buildingHeight: mesh.metadata?.buildingHeight,
            activeOverlay: mesh.metadata?.activeOverlay
        };
        this.applyDataVisuals(mesh, data);
        this.trackedBuildings.add(mesh);
        this.syncWarningFires(this.getTrackedBuildings());
    }

    public syncWarningFires(buildings: Iterable<Mesh>): void {
        const nextTargets = new Map<string, Mesh>();

        for (const mesh of buildings) {
            const age = mesh.metadata?.age ?? 0;
            const depth = mesh.metadata?.depth ?? 0;
            if (age > 120 && depth > 0) {
                nextTargets.set(mesh.name, mesh);
            }
        }

        for (const [name, mesh] of nextTargets.entries()) {
            if (!this.activeFireEffects.has(name)) {
                this.attachWarningFire(mesh);
            }
        }

        for (const [name] of this.activeFireEffects.entries()) {
            if (!nextTargets.has(name)) {
                this.clearWarningFire(name);
            }
        }
    }

    private getTrackedBuildings(): Mesh[] {
        const activeMeshes: Mesh[] = [];
        for (const mesh of this.trackedBuildings) {
            if (!mesh.isDisposed()) {
                activeMeshes.push(mesh);
            }
        }
        return activeMeshes;
    }

    private applyDataVisuals(mesh: Mesh, data: BuildingLayoutData): void {
        const fillRatio = Math.min(1.0, data.depth / Math.max(1, data.capacity));
        const width = mesh.metadata?.footprintWidth ?? 3;
        const depth = mesh.metadata?.footprintDepth ?? 3;
        const height = mesh.metadata?.buildingHeight ?? 12;

        // Message age drives the color of lit floors.
        let color = new Color3(0.2, 0.6, 1.0);
        let statusKey = "blue";
        if (data.age > 60) {
            color = new Color3(1, 0.16, 0.1);
            statusKey = "red";
        } else if (data.age >= 30) {
            color = new Color3(1, 0.5, 0.08);
            statusKey = "orange";
        } else if (data.age >= 10) {
            color = new Color3(1, 0.88, 0.24);
            statusKey = "yellow";
        }

        const idleMaterialKey = statusKey === "blue" ? "idle_dim" : "idle_bright";
        const hoverMaterialKey = "idle_bright";
        const activeMaterialKey = `active_${statusKey}`;

        let material = this.materials.get(idleMaterialKey);
        let hoverMaterial = this.materials.get(hoverMaterialKey);
        let activeMaterial = this.materials.get(activeMaterialKey);

        if (!material) {
            material = this.createTiledBuildingMaterial(idleMaterialKey, null, statusKey === "blue" ? "dim" : "bright");
            this.materials.set(idleMaterialKey, material);
        }

        if (!hoverMaterial) {
            hoverMaterial = this.createTiledBuildingMaterial(hoverMaterialKey, null, "bright");
            this.materials.set(hoverMaterialKey, hoverMaterial);
        }

        if (!activeMaterial) {
            activeMaterial = this.createTiledBuildingMaterial(activeMaterialKey, color, "active");
            this.materials.set(activeMaterialKey, activeMaterial);
        }

        this.applyWindowTiling(mesh, width, depth, height);
        mesh.material = material;
        mesh.metadata.visualCategory = statusKey;
        mesh.metadata.baseVisibility = statusKey === "blue" ? 0.35 : 1;
        mesh.metadata.baseMaterial = material;
        mesh.metadata.hoverMaterial = hoverMaterial ?? material;
        mesh.visibility = mesh.metadata.baseVisibility;

        this.syncActiveOverlay(mesh, width, depth, height, fillRatio, activeMaterial);
    }

    private createTiledBuildingMaterial(
        key: string,
        accentColor: Color3 | null,
        mode: "dim" | "bright" | "active"
    ): PBRMaterial {
        const material = new PBRMaterial(key, this.scene);
        material.albedoColor = mode === "active"
            ? new Color3(
                0.32 + ((accentColor?.r ?? 0) * 0.45),
                0.32 + ((accentColor?.g ?? 0) * 0.45),
                0.32 + ((accentColor?.b ?? 0) * 0.45)
            )
            : new Color3(0.08, 0.09, 0.12);
        material.metallic = 0.18;
        material.roughness = 0.72;
        material.environmentIntensity = 0.35;
        material.emissiveColor = mode === "active" ? (accentColor ?? Color3.White()) : Color3.White();
        material.emissiveIntensity = mode === "active" ? 2.2 : (mode === "dim" ? 0.7 : 1.35);

        const tex = this.getOrCreateFacadeTexture(key, accentColor, mode);
        material.emissiveTexture = tex;
        material.albedoTexture = tex;
        return material;
    }

    private getOrCreateFacadeTexture(key: string, accentColor: Color3 | null, mode: "dim" | "bright" | "active"): DynamicTexture {
        const existing = this.facadeTextures.get(key);
        if (existing) {
            return existing;
        }

        const tex = new DynamicTexture(`tex_${key}`, { width: 128, height: 128 }, this.scene, false);
        tex.wrapU = Texture.WRAP_ADDRESSMODE;
        tex.wrapV = Texture.WRAP_ADDRESSMODE;

        const ctx = tex.getContext();
        ctx.fillStyle = mode === "dim" ? "#0f1621" : "#101720";
        ctx.fillRect(0, 0, 128, 128);

        const brightWhiteAlpha = mode === "dim" ? 0.28 : 0.86;
        const quietWhiteAlpha = mode === "dim" ? 0.08 : 0.18;
        const litInsetAlpha = mode === "active" ? 0.98 : 0.22;

        ctx.fillStyle = `rgba(255,255,255,${brightWhiteAlpha})`;
        ctx.fillRect(28, 22, 72, 84);

        if (mode === "active" && accentColor) {
            ctx.fillStyle = "rgba(255,255,255,0.42)";
            ctx.fillRect(36, 30, 56, 68);
            ctx.fillStyle = `rgba(${Math.round(accentColor.r * 255)},${Math.round(accentColor.g * 255)},${Math.round(accentColor.b * 255)},${litInsetAlpha})`;
            ctx.fillRect(42, 36, 44, 56);
        } else {
            ctx.fillStyle = `rgba(210,225,255,${quietWhiteAlpha})`;
            ctx.fillRect(40, 34, 48, 56);
        }

        tex.update();
        this.facadeTextures.set(key, tex);
        return tex;
    }

    private syncActiveOverlay(mesh: Mesh, width: number, depth: number, height: number, fillRatio: number, activeMaterial: PBRMaterial): void {
        const activeHeight = Math.max(0, height * fillRatio);
        let overlay = mesh.metadata?.activeOverlay as Mesh | undefined;

        if (!overlay) {
            overlay = MeshBuilder.CreateBox(`${mesh.name}_activeOverlay`, {
                width: width + 0.06,
                depth: depth + 0.06,
                height: 1
            }, this.scene);
            overlay.parent = mesh;
            overlay.isPickable = false;
            overlay.metadata = { type: "queueOverlay" };
            mesh.metadata.activeOverlay = overlay;
        }

        overlay.material = activeMaterial;
        if (activeHeight <= 0.02) {
            overlay.setEnabled(false);
            return;
        }

        overlay.setEnabled(true);
        overlay.scaling.set(1, activeHeight, 1);
        overlay.position.set(0, -(height / 2) + (activeHeight / 2), 0);
        this.applyWindowTiling(overlay, width + 0.06, depth + 0.06, activeHeight);
    }

    private applyWindowTiling(mesh: Mesh, width: number, depth: number, height: number): void {
        const uFrontBack = Math.max(1, Math.round(width * this.WINDOW_TILE_DENSITY));
        const uSides = Math.max(1, Math.round(depth * this.WINDOW_TILE_DENSITY));
        const vTiles = Math.max(1, Math.round(height * this.WINDOW_TILE_DENSITY));

        const faceUv: number[][] = [
            [0, vTiles, uFrontBack, vTiles, uFrontBack, 0, 0, 0],
            [0, vTiles, uFrontBack, vTiles, uFrontBack, 0, 0, 0],
            [0, vTiles, uSides, vTiles, uSides, 0, 0, 0],
            [0, vTiles, uSides, vTiles, uSides, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0, 0, 0, 0, 0]
        ];

        const uvs: number[] = [];
        for (const face of faceUv) {
            uvs.push(...face);
        }
        mesh.setVerticesData(VertexBuffer.UVKind, uvs, true);
    }

    private attachWarningFire(mesh: Mesh): void {
        const height = mesh.getBoundingInfo().boundingBox.extendSize.y * 2;
        const fireRoot = MeshBuilder.CreateBox(`${mesh.name}_fire_root`, { size: 0.1 }, this.scene);
        fireRoot.parent = mesh;
        fireRoot.isVisible = false;
        fireRoot.isPickable = false;
        fireRoot.position = new Vector3(0, (height * 0.5) + 0.75, 0);
        fireRoot.metadata = {
            type: "warningFire"
        };

        const flameMaterial = this.getFireMaterial();
        const fireCoreMaterial = this.getFireCoreMaterial();
        const fireGlowMaterial = this.getFireGlowMaterial();
        const smokeMaterial = this.getSmokeMaterial();
        const flameHeight = Math.max(4.8, height * 0.16);
        const flameWidth = Math.max(1.8, flameHeight * 0.42);
        const flameOffsets = [
            new Vector3(0, flameHeight * 0.16, 0),
            new Vector3(0.7, flameHeight * 0.18, 0.3),
            new Vector3(-0.75, flameHeight * 0.13, -0.25),
            new Vector3(0.3, flameHeight * 0.11, -0.8),
            new Vector3(-0.25, flameHeight * 0.14, 0.72)
        ];

        flameOffsets.forEach((offset, index) => {
            const rotation = (index % 3) * (Math.PI / 3);
            const outerPlane = MeshBuilder.CreatePlane(`${mesh.name}_fire_flame_${index}`, {
                width: flameWidth * (index === 0 ? 1.1 : 0.92),
                height: flameHeight * (index === 0 ? 1.15 : 0.9)
            }, this.scene);
            outerPlane.parent = fireRoot;
            outerPlane.rotation.y = rotation;
            outerPlane.position.copyFrom(offset);
            outerPlane.material = flameMaterial;
            outerPlane.billboardMode = Mesh.BILLBOARDMODE_NONE;
            outerPlane.isPickable = false;
            outerPlane.metadata = {
                type: "firePlane",
                baseHeight: outerPlane.position.y,
                baseScaleX: outerPlane.scaling.x,
                baseScaleY: outerPlane.scaling.y,
                phase: index * 0.8,
                wobble: 0.08 + (index * 0.025)
            };

            const innerPlane = MeshBuilder.CreatePlane(`${mesh.name}_fire_core_${index}`, {
                width: flameWidth * 0.48,
                height: flameHeight * (index === 0 ? 0.72 : 0.56)
            }, this.scene);
            innerPlane.parent = outerPlane;
            innerPlane.position.z = -0.02;
            innerPlane.position.y = flameHeight * 0.03;
            innerPlane.material = fireCoreMaterial;
            innerPlane.billboardMode = Mesh.BILLBOARDMODE_NONE;
            innerPlane.isPickable = false;
            innerPlane.metadata = {
                type: "fireCore",
                phase: (index * 0.8) + 0.35
            };
        });

        const glow = MeshBuilder.CreatePlane(`${mesh.name}_fire_glow`, {
            width: flameWidth * 2.8,
            height: flameWidth * 2.8
        }, this.scene);
        glow.parent = fireRoot;
        glow.rotation.x = Math.PI / 2;
        glow.position.y = 0.04;
        glow.material = fireGlowMaterial;
        glow.isPickable = false;
        glow.metadata = {
            type: "fireGlow"
        };

        [0, 1, 2].forEach((index) => {
            const smoke = MeshBuilder.CreatePlane(`${mesh.name}_fire_smoke_${index}`, {
                width: flameWidth * (1.45 + (index * 0.18)),
                height: flameHeight * (0.95 + (index * 0.14))
            }, this.scene);
            smoke.parent = fireRoot;
            smoke.position.y = flameHeight * (0.85 + (index * 0.32));
            smoke.rotation.y = index * (Math.PI / 2);
            smoke.material = smokeMaterial;
            smoke.isPickable = false;
            smoke.metadata = {
                type: "smokePlane",
                baseY: smoke.position.y,
                phase: index * 1.2,
                driftX: (index - 1) * 0.18
            };
        });

        const light = new PointLight(`${mesh.name}_fire_light`, new Vector3(0, flameHeight * 0.45, 0), this.scene);
        light.parent = fireRoot;
        light.diffuse = new Color3(1.0, 0.45, 0.08);
        light.specular = new Color3(1.0, 0.3, 0.05);
        light.intensity = 4.2;
        light.range = 22;

        this.activeFireEffects.set(mesh.name, {
            targetMesh: mesh,
            rootMesh: fireRoot,
            flameMeshes: fireRoot.getChildren(undefined, false).filter((child) => child.metadata?.type === "firePlane") as Mesh[],
            coreMeshes: fireRoot.getChildren(undefined, false)
                .flatMap((child) => child.getChildren(undefined, false))
                .filter((child) => child.metadata?.type === "fireCore") as Mesh[],
            glowMesh: fireRoot.getChildren(undefined, false).find((child) => child.metadata?.type === "fireGlow") as Mesh | null,
            smokeMeshes: fireRoot.getChildren(undefined, false).filter((child) => child.metadata?.type === "smokePlane") as Mesh[],
            light
        });
    }

    private tickWarningFires(): void {
        if (this.activeFireEffects.size === 0) return;

        const now = performance.now();
        if ((now - this.lastFireTickAt) < this.FIRE_TICK_INTERVAL_MS) {
            return;
        }
        this.lastFireTickAt = now;

        const time = now * 0.004;
        for (const effect of this.activeFireEffects.values()) {
            if (!effect.targetMesh.isVisible) {
                continue;
            }

            effect.rootMesh.position.x = Math.sin(time * 0.9 + effect.targetMesh.uniqueId) * 0.12;
            effect.rootMesh.position.z = Math.cos(time * 0.7 + effect.targetMesh.uniqueId) * 0.12;

            for (const child of effect.flameMeshes) {
                const phase = child.metadata?.phase ?? 0;
                const wobble = child.metadata?.wobble ?? 0.16;
                const lift = 1 + (Math.sin(time * 2.7 + phase) * 0.12);
                child.scaling.y = (child.metadata?.baseScaleY ?? 1) * (0.86 + (lift * 0.22));
                child.scaling.x = (child.metadata?.baseScaleX ?? 1) * (0.94 + (Math.cos(time * 3.5 + phase) * wobble));
                child.position.y = (child.metadata?.baseHeight ?? 0) + (Math.sin(time * 3.2 + phase) * 0.16);
            }

            for (const child of effect.coreMeshes) {
                const phase = child.metadata?.phase ?? 0;
                child.scaling.y = 0.88 + (Math.sin(time * 4.4 + phase) * 0.12);
                child.scaling.x = 0.9 + (Math.cos(time * 5.0 + phase) * 0.08);
            }

            if (effect.glowMesh) {
                const pulse = 0.92 + (Math.sin(time * 4.1) * 0.06);
                effect.glowMesh.scaling.x = pulse;
                effect.glowMesh.scaling.y = pulse;
            }

            for (const child of effect.smokeMeshes) {
                const phase = child.metadata?.phase ?? 0;
                child.scaling.setAll(0.96 + (Math.sin(time * 0.6 + phase) * 0.08));
                child.position.y = (child.metadata?.baseY ?? 0) + (Math.sin(time * 0.8 + phase) * 0.28);
                child.position.x = (child.metadata?.driftX ?? 0) + (Math.sin(time * 0.55 + phase) * 0.16);
                child.rotation.y += 0.0018;
            }

            effect.light.intensity = 4.1 + (Math.sin(time * 5.2 + effect.targetMesh.uniqueId) * 0.75) + (Math.sin(time * 9.1 + effect.targetMesh.uniqueId) * 0.35);
        }
    }

    private clearWarningFire(meshName: string): void {
        const effect = this.activeFireEffects.get(meshName);
        if (effect) {
            effect.light.dispose();
            effect.rootMesh.dispose(false, false);
            this.activeFireEffects.delete(meshName);
        }
    }

    private getFireMaterial(): StandardMaterial {
        if (this.fireMaterial) return this.fireMaterial;

        const tex = new DynamicTexture("warningFireTexture", { width: 256, height: 512 }, this.scene, true);
        const ctx = tex.getContext();
        const grad = ctx.createLinearGradient(128, 512, 128, 0);
        grad.addColorStop(0.0, "rgba(255,40,0,0)");
        grad.addColorStop(0.12, "rgba(255,120,0,0.75)");
        grad.addColorStop(0.45, "rgba(255,180,30,0.95)");
        grad.addColorStop(0.78, "rgba(255,245,180,0.72)");
        grad.addColorStop(1.0, "rgba(255,255,255,0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(128, 8);
        ctx.lineTo(192, 88);
        ctx.lineTo(216, 188);
        ctx.lineTo(198, 304);
        ctx.lineTo(160, 430);
        ctx.lineTo(128, 500);
        ctx.lineTo(94, 430);
        ctx.lineTo(58, 304);
        ctx.lineTo(42, 188);
        ctx.lineTo(66, 88);
        ctx.fill();

        tex.update();

        this.fireMaterial = new StandardMaterial("warningFireMat", this.scene);
        this.fireMaterial.diffuseTexture = tex;
        this.fireMaterial.opacityTexture = tex;
        this.fireMaterial.useAlphaFromDiffuseTexture = true;
        this.fireMaterial.disableLighting = true;
        this.fireMaterial.backFaceCulling = false;
        this.fireMaterial.diffuseColor = new Color3(1, 0.8, 0.3);
        this.fireMaterial.emissiveColor = new Color3(1.0, 0.45, 0.08);
        return this.fireMaterial;
    }

    private getFireCoreMaterial(): StandardMaterial {
        if (this.fireCoreMaterial) return this.fireCoreMaterial;

        const tex = new DynamicTexture("warningFireCoreTexture", { width: 128, height: 256 }, this.scene, true);
        const ctx = tex.getContext();
        const grad = ctx.createLinearGradient(64, 256, 64, 0);
        grad.addColorStop(0.0, "rgba(255,255,255,0)");
        grad.addColorStop(0.18, "rgba(255,230,120,0.75)");
        grad.addColorStop(0.52, "rgba(255,248,210,0.95)");
        grad.addColorStop(1.0, "rgba(255,255,255,0)");

        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.moveTo(64, 8);
        ctx.lineTo(92, 52);
        ctx.lineTo(98, 122);
        ctx.lineTo(80, 190);
        ctx.lineTo(64, 244);
        ctx.lineTo(50, 192);
        ctx.lineTo(30, 122);
        ctx.lineTo(36, 52);
        ctx.fill();

        tex.update();

        this.fireCoreMaterial = new StandardMaterial("warningFireCoreMat", this.scene);
        this.fireCoreMaterial.diffuseTexture = tex;
        this.fireCoreMaterial.opacityTexture = tex;
        this.fireCoreMaterial.useAlphaFromDiffuseTexture = true;
        this.fireCoreMaterial.disableLighting = true;
        this.fireCoreMaterial.backFaceCulling = false;
        this.fireCoreMaterial.emissiveColor = new Color3(1.0, 0.95, 0.7);
        return this.fireCoreMaterial;
    }

    private getSmokeMaterial(): StandardMaterial {
        if (this.smokeMaterial) return this.smokeMaterial;

        const tex = new DynamicTexture("warningSmokeTexture", { width: 256, height: 256 }, this.scene, true);
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 138, 12, 128, 128, 104);
        grad.addColorStop(0.0, "rgba(90,90,90,0.52)");
        grad.addColorStop(0.45, "rgba(70,70,70,0.28)");
        grad.addColorStop(1.0, "rgba(30,30,30,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(128, 128, 104, 0, Math.PI * 2);
        ctx.fill();
        tex.update();

        this.smokeMaterial = new StandardMaterial("warningSmokeMat", this.scene);
        this.smokeMaterial.diffuseTexture = tex;
        this.smokeMaterial.opacityTexture = tex;
        this.smokeMaterial.useAlphaFromDiffuseTexture = true;
        this.smokeMaterial.disableLighting = true;
        this.smokeMaterial.backFaceCulling = false;
        this.smokeMaterial.emissiveColor = new Color3(0.14, 0.14, 0.14);
        return this.smokeMaterial;
    }

    private getFireGlowMaterial(): StandardMaterial {
        if (this.fireGlowMaterial) return this.fireGlowMaterial;

        const tex = new DynamicTexture("warningFireGlowTexture", { width: 256, height: 256 }, this.scene, true);
        const ctx = tex.getContext();
        const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 110);
        grad.addColorStop(0.0, "rgba(255,245,180,0.82)");
        grad.addColorStop(0.28, "rgba(255,160,40,0.48)");
        grad.addColorStop(0.7, "rgba(255,80,10,0.14)");
        grad.addColorStop(1.0, "rgba(255,80,10,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(128, 128, 110, 0, Math.PI * 2);
        ctx.fill();
        tex.update();

        this.fireGlowMaterial = new StandardMaterial("warningFireGlowMat", this.scene);
        this.fireGlowMaterial.diffuseTexture = tex;
        this.fireGlowMaterial.opacityTexture = tex;
        this.fireGlowMaterial.useAlphaFromDiffuseTexture = true;
        this.fireGlowMaterial.disableLighting = true;
        this.fireGlowMaterial.backFaceCulling = false;
        this.fireGlowMaterial.emissiveColor = new Color3(1.0, 0.55, 0.16);
        return this.fireGlowMaterial;
    }
}

// Helper block to avoid manual matrix if we just use bounding boxes, but creating it with height and setting Y is fine.
