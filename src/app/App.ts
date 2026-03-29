import { Engine, Scene, HemisphericLight, Vector3, Color3, ArcRotateCamera, Animation, CubicEase, EasingFunction, PointerEventTypes, HighlightLayer, Mesh } from "@babylonjs/core";
import { createMainScene } from "../scene/createScene";
import { TopologyLoader } from "../data/TopologyLoader";
import { BuildingManager } from "../city/BuildingManager";
import { HighwayRenderer } from "../network/HighwayRenderer";
import { layoutWorld } from "../world/WorldLayout";
import { mapChannelsToHighways } from "../network/ChannelMapper";
import { Overlay } from "../ui/Overlay";
import { LabelManager } from "../ui/LabelManager";
import { generateTerrain } from "../terrain/TerrainGenerator";
import { LodManager } from "../city/LodManager";
import { ThemeManager } from "../ui/ThemeManager";
import { SearchCli, SearchEntity } from "../ui/SearchCli";
import { TrafficManager } from "../city/TrafficManager";
import { VegetationManager } from "../terrain/VegetationManager";
import { TopologyData } from "../data/TopologyTypes";

export class App {
    private engine: Engine;
    private scene: Scene;
    private loader: TopologyLoader;
    private buildingManager: BuildingManager;
    private highwayRenderer: HighwayRenderer;
    private labelManager: LabelManager;
    private lodManager: LodManager;
    private themeManager: ThemeManager;
    private searchCli: SearchCli;
    private trafficManager: TrafficManager;
    private vegetationManager: VegetationManager;
    private highlightLayer: HighlightLayer;
    private selectedMesh: Mesh | null = null;
    private hoveredTranslucentBuilding: Mesh | null = null;
    private blueVisibilityDirty = true;
    private lastInteractionAt = performance.now();
    private renderFrameCount = 0;
    private lastBlueSyncTier: "FAR" | "MEDIUM" | "CLOSE" | null = null;
    private dataLoopTimer: ReturnType<typeof setTimeout> | null = null;
    private lastTopologySignature: string | null = null;

    constructor(private canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = createMainScene(this.engine, this.canvas);

        const light = new HemisphericLight("globalLight", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.6;
        light.specular = new Color3(0.2, 0.2, 0.2);

        this.loader = new TopologyLoader();
        this.buildingManager = new BuildingManager(this.scene);
        this.highwayRenderer = new HighwayRenderer(this.scene);
        this.labelManager = new LabelManager(this.scene);
        this.lodManager = new LodManager(this.scene);
        this.themeManager = new ThemeManager(this.scene);
        this.trafficManager = new TrafficManager(this.scene);
        this.vegetationManager = new VegetationManager(this.scene);
        this.highlightLayer = new HighlightLayer("selectionHighlight", this.scene);
        this.highlightLayer.innerGlow = true;
        this.highlightLayer.outerGlow = false;

        const overlay = new Overlay();

        // Apply initial theme and keep Overlay in sync
        this.themeManager.apply("night");
        overlay.applyTheme(this.themeManager.getTheme());
        this.themeManager.onChange(theme => overlay.applyTheme(theme));

        // Wire the theme button to cycle through themes
        overlay.setThemeToggleCallback(() => this.themeManager.cycle());

        // Wire navigation buttons
        overlay.setNavCallbacks(
            () => this.zoomToNearest("district"),
            () => this.zoomToNearest("city"),
            () => this.zoomToNearest("world")
        );

        // Search CLI
        this.searchCli = new SearchCli("ui-layer");
        this.searchCli.onSelect = (entity) => this.zoomToEntity(entity);

        this.engine.resize();

        window.addEventListener("resize", () => {
            if (this.engine) {
                this.engine.resize();
            }
        });
        window.addEventListener("wheel", () => this.markInteraction(), { passive: true });
        window.addEventListener("keydown", () => this.markInteraction());

        // Setup interaction
        this.scene.onPointerMove = () => {
            this.markInteraction();
            const hit = this.scene.pick(this.scene.pointerX, this.scene.pointerY);
            if (hit && hit.pickedMesh && hit.pickedMesh.metadata) {
                this.updateHoveredBuildingVisibility(hit.pickedMesh as Mesh);
                const meta = hit.pickedMesh.metadata;
                
                let infoHtml = "";
                if (meta.type === "queue") {
                    infoHtml = `
                        <div style="color:#4af; font-weight:bold; margin-bottom:4px;">Queue (Building)</div>
                        <div style="color:#fff; font-size:14px; margin-bottom:8px;">${meta.name}</div>
                        <div style="display:grid; grid-template-columns: 80px 1fr; gap:4px; font-size:12px; color:#ddd;">
                            <div style="color:#aaa;">Capacity:</div><div>${meta.capacity} <span style="font-size:10px;color:#888;">(Height)</span></div>
                            <div style="color:#aaa;">Depth:</div><div>${meta.depth} <span style="font-size:10px;color:#888;">(Glow)</span></div>
                            <div style="color:#aaa;">Age:</div><div>${meta.age}s <span style="font-size:10px;color:#888;">(Color)</span></div>
                            <div style="color:#aaa;">Host QM:</div><div>${meta.parentQm}</div>
                        </div>
                    `;
                } else if (meta.type === "district") {
                    infoHtml = `
                        <div style="color:#7df; font-weight:bold; margin-bottom:4px;">Queue Manager (District)</div>
                        <div style="color:#fff; font-size:14px; margin-bottom:8px;">${meta.qmName ?? "Unknown QM"}</div>
                        <div style="display:grid; grid-template-columns: 90px 1fr; gap:4px; font-size:12px; color:#ddd;">
                            <div style="color:#aaa;">CPU:</div><div>${Math.round(meta.cpuUsagePercent ?? 0)}% <span style="font-size:10px;color:#888;">(Slab)</span></div>
                            <div style="color:#aaa;">Memory:</div><div>${Math.round(meta.memoryUsagePercent ?? 0)}% <span style="font-size:10px;color:#888;">(Border)</span></div>
                        </div>
                    `;
                } else if (meta.type === "channel") {
                    infoHtml = `
                        <div style="color:#4af; font-weight:bold; margin-bottom:4px;">Channel (Highway)</div>
                        <div style="color:#fff; font-size:14px; margin-bottom:8px;">${meta.name}</div>
                        <div style="display:grid; grid-template-columns: 80px 1fr; gap:4px; font-size:12px; color:#ddd;">
                            <div style="color:#aaa;">Status:</div><div>${meta.status} <span style="font-size:10px;color:#888;">(Color)</span></div>
                            <div style="color:#aaa;">Traffic:</div><div>${meta.traffic.toFixed(1)} <span style="font-size:10px;color:#888;">(Width)</span></div>
                        </div>
                    `;
                }

                if (infoHtml !== "") {
                    overlay.showEntityInfo(infoHtml);
                }
            } else {
                this.updateHoveredBuildingVisibility(null);
                overlay.showEntityInfo("<div style='color:#888; font-style:italic;'>Hover an entity...</div>");
            }
        };

        this.scene.onPointerObservable.add((pointerInfo) => {
            if (pointerInfo.type === PointerEventTypes.POINTERDOUBLETAP) {
                const hit = pointerInfo.pickInfo;
                if (hit && hit.pickedMesh && hit.pickedMesh.metadata) {
                    const meta = hit.pickedMesh.metadata;
                    if (meta.type === "queue") {
                        this.highlightMesh(hit.pickedMesh as Mesh);
                        this.animateQueueFlyover(hit.pickedMesh.position.clone(), 100);
                    } else if (meta.type === "district") {
                        this.animateCamera(hit.pickedMesh.position.clone(), 180);
                    } else if (meta.type === "cluster") {
                        this.animateCamera(hit.pickedMesh.position.clone(), 400);
                    }
                }
            }
        });

        // Trigger updates
        this.startDataLoop(overlay);
    }

    private async startDataLoop(overlay: Overlay) {
        // Initial load
        this.updateWorld(overlay);
        this.scheduleNextWorldUpdate(overlay);
    }

    private scheduleNextWorldUpdate(overlay: Overlay): void {
        if (this.dataLoopTimer) {
            clearTimeout(this.dataLoopTimer);
        }

        const delayMs = 30000;
        this.dataLoopTimer = setTimeout(() => {
            this.updateWorld(overlay);
            this.scheduleNextWorldUpdate(overlay);
        }, delayMs);
    }

    private updateWorld(overlay: Overlay) {
        const data = this.loader.getMockData();
        const topologySignature = this.buildTopologySignature(data);

        // Update overlay timestamp for the latest poll even if no rendering work is needed.
        overlay.updateTimestamp(data.timestamp);

        if (topologySignature === this.lastTopologySignature) {
            return;
        }
        this.lastTopologySignature = topologySignature;

        // 1. Calculate Layout
        const layoutResult = layoutWorld(data.clusters);
        const cityLayouts = layoutResult.cities;
        const highwayLayouts = mapChannelsToHighways(data.channels, cityLayouts);

        // First time initialization for dynamic terrain
        let terrain = this.scene.getMeshByName("terrain");
        if (!terrain) {
            console.log(`Generating Dynamic Terrain with Size: ${layoutResult.recommendedWorldSize}`);
            generateTerrain(this.scene, layoutResult.recommendedWorldSize, cityLayouts);
            this.vegetationManager.populate(layoutResult.recommendedWorldSize, cityLayouts);

            // Expand camera zoom limit to fit the new world size
            const cam = this.scene.activeCamera as import("@babylonjs/core").ArcRotateCamera;
            if (cam) {
                cam.upperRadiusLimit = layoutResult.recommendedWorldSize * 1.5;
                // Start securely at the outer orbit matching the "Orbit All" button
                cam.radius = cam.upperRadiusLimit * 0.8;
                cam.target = Vector3.Zero();
            }
        }

        // 2. Render UI/3D
        // In FAR LOD tier buildings show simple coloured blocks, so skip the
        // expensive per-building PBR data update — they'll catch up on zoom-in.
        // expensive per-building PBR data update -- they'll catch up on zoom-in.
        const skipBuildingDetails = this.lodManager.currentTier === "FAR";
        this.buildingManager.updateFromLayout(cityLayouts, skipBuildingDetails, this.lodManager.visibleCityCenters);
        this.highwayRenderer.updateHighways(highwayLayouts);
        this.labelManager.updateLabels(cityLayouts);
        // Cache layout for render loop animation hooks where needed
        (this as any).latestCityLayouts = cityLayouts;
        (this as any).latestHighwayLayouts = highwayLayouts;
        this.trafficManager.syncPool(this.buildingManager.districts, this.lodManager.currentTier, cityLayouts, highwayLayouts);
        this.blueVisibilityDirty = true;

        // 3. Update search index
        this.updateSearchIndex(highwayLayouts);
    }

    private buildTopologySignature(data: TopologyData): string {
        const parts: string[] = [];

        for (const cluster of data.clusters) {
            parts.push(`c:${cluster.name}`);
            for (const qm of cluster.queueManagers) {
                parts.push(`q:${qm.name}:${qm.cpuUsagePercent ?? 0}:${qm.memoryUsagePercent ?? 0}`);
                for (const queue of qm.queues) {
                    parts.push(
                        `${queue.name}:${queue.capacity}:${queue.depth}:${queue.oldestMessageAgeSeconds}`
                    );
                }
            }
        }

        for (const channel of data.channels) {
            parts.push(
                `h:${channel.fromCluster}:${channel.fromQueueManager}:${channel.toCluster}:${channel.toQueueManager}:${channel.status}:${channel.traffic.toFixed(4)}`
            );
        }

        return parts.join("|");
    }

    private updateSearchIndex(highwayLayouts: ReturnType<typeof mapChannelsToHighways>): void {
        const entities: SearchEntity[] = [];

        // Add queues from building map
        for (const [name, entry] of this.buildingManager.buildings.entries()) {
            entities.push({
                name,
                type: "queue",
                position: entry.mesh.position.clone(),
                meta: entry.mesh.metadata?.parentQm
            });
        }

        // Add channels from highway layout midpoints
        for (const hw of highwayLayouts) {
            const mid = Vector3.Center(hw.fromPos, hw.toPos);
            mid.y += 5; // hover above ground
            entities.push({
                name: hw.name,
                type: "channel",
                position: mid
            });
        }

        this.searchCli.updateIndex(entities);
    }

    private animateCamera(targetPos: Vector3, targetRadius: number): void {
        const cam = this.scene.activeCamera as ArcRotateCamera;
        if (!cam) return;
        const frameRate = 60;
        const totalFrames = 80;

        const targetAnim = new Animation(
            "camTargetAnim", "target", frameRate,
            Animation.ANIMATIONTYPE_VECTOR3,
            Animation.ANIMATIONLOOPMODE_CONSTANT
        );
        targetAnim.setKeys([
            { frame: 0, value: cam.target.clone() },
            { frame: totalFrames, value: targetPos.clone() }
        ]);
        const ease1 = new CubicEase();
        ease1.setEasingMode(EasingFunction.EASINGMODE_EASEOUT);
        targetAnim.setEasingFunction(ease1);

        const radiusAnim = new Animation(
            "camRadiusAnim", "radius", frameRate,
            Animation.ANIMATIONTYPE_FLOAT,
            Animation.ANIMATIONLOOPMODE_CONSTANT
        );
        radiusAnim.setKeys([
            { frame: 0, value: cam.radius },
            { frame: totalFrames, value: targetRadius }
        ]);
        const ease2 = new CubicEase();
        ease2.setEasingMode(EasingFunction.EASINGMODE_EASEOUT);
        radiusAnim.setEasingFunction(ease2);

        cam.animations = [targetAnim, radiusAnim];
        this.scene.beginAnimation(cam, 0, totalFrames, false);
    }

    private animateQueueFlyover(targetPos: Vector3, finalRadius: number): void {
        const cam = this.scene.activeCamera as ArcRotateCamera;
        if (!cam) return;
        
        const distance = Vector3.Distance(cam.target, targetPos);
        if (distance < 400) {
            this.animateCamera(targetPos, finalRadius);
            return;
        }

        const frameRate = 60;
        const totalFrames = 150;
        const flyRadius = Math.max(400, cam.radius); 

        const targetAnim = new Animation(
            "camTargetAnim", "target", frameRate,
            Animation.ANIMATIONTYPE_VECTOR3,
            Animation.ANIMATIONLOOPMODE_CONSTANT
        );
        targetAnim.setKeys([
            { frame: 0, value: cam.target.clone() },
            { frame: totalFrames, value: targetPos.clone() }
        ]);
        const ease3 = new CubicEase();
        ease3.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
        targetAnim.setEasingFunction(ease3);

        const radiusAnim = new Animation(
            "camRadiusAnim", "radius", frameRate,
            Animation.ANIMATIONTYPE_FLOAT,
            Animation.ANIMATIONLOOPMODE_CONSTANT
        );
        radiusAnim.setKeys([
            { frame: 0, value: cam.radius },
            { frame: totalFrames / 2, value: flyRadius }, // Apex altitude mid-transit
            { frame: totalFrames, value: finalRadius } 
        ]);
        const ease4 = new CubicEase();
        ease4.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
        radiusAnim.setEasingFunction(ease4);

        cam.animations = [targetAnim, radiusAnim];
        this.scene.beginAnimation(cam, 0, totalFrames, false);
    }

    private zoomToEntity(entity: SearchEntity): void {
        const mesh = Array.from(this.buildingManager.buildings.values())
            .find(b => b.mesh.name === entity.name)?.mesh;
        
        if (entity.type === "queue") {
            if (mesh) this.highlightMesh(mesh);
            this.animateQueueFlyover(entity.position, 100);
        } else {
            this.animateCamera(entity.position, 200);
        }
    }

    private highlightMesh(mesh: Mesh): void {
        if (this.selectedMesh) {
            this.highlightLayer.removeMesh(this.selectedMesh);
        }
        this.selectedMesh = mesh;
        this.highlightLayer.addMesh(mesh, new Color3(1, 1, 0)); // Bright yellow highlight
        this.blueVisibilityDirty = true;
    }

    private updateHoveredBuildingVisibility(mesh: Mesh | null): void {
        if (this.hoveredTranslucentBuilding && this.hoveredTranslucentBuilding !== mesh) {
            const keepInspectionState = this.selectedMesh === this.hoveredTranslucentBuilding;
            if (keepInspectionState) {
                return;
            }
            const baseVisibility = this.hoveredTranslucentBuilding.metadata?.baseVisibility ?? 1;
            this.hoveredTranslucentBuilding.material = this.hoveredTranslucentBuilding.metadata?.baseMaterial ?? this.hoveredTranslucentBuilding.material;
            this.hoveredTranslucentBuilding.visibility = baseVisibility;
            this.hoveredTranslucentBuilding = null;
            this.blueVisibilityDirty = true;
        }

        if (!mesh || mesh.metadata?.type !== "queue" || mesh.metadata?.visualCategory !== "blue") {
            return;
        }

        mesh.material = mesh.metadata?.hoverMaterial ?? mesh.material;
        mesh.visibility = 1;
        this.hoveredTranslucentBuilding = mesh;
        this.blueVisibilityDirty = true;
    }

    private syncBlueBuildingVisibility(): void {
        const isCloseView = this.lodManager.currentTier === "CLOSE";

        for (const entry of this.buildingManager.buildings.values()) {
            const mesh = entry.mesh;
            if (!mesh.isVisible || mesh.metadata?.type !== "queue") continue;

            if (!isCloseView) {
                mesh.visibility = 1;
                continue;
            }

            if (mesh.metadata?.visualCategory === "blue") {
                const isInspected = this.hoveredTranslucentBuilding === mesh || this.selectedMesh === mesh;
                mesh.material = isInspected
                    ? (mesh.metadata?.hoverMaterial ?? mesh.material)
                    : (mesh.metadata?.baseMaterial ?? mesh.material);
                mesh.visibility = isInspected ? 1 : (mesh.metadata?.baseVisibility ?? 0.35);
            } else {
                mesh.material = mesh.metadata?.baseMaterial ?? mesh.material;
                mesh.visibility = 1;
            }
        }

        this.lastBlueSyncTier = this.lodManager.currentTier;
        this.blueVisibilityDirty = false;
    }

    private markInteraction(): void {
        this.lastInteractionAt = performance.now();
    }

    private isIdle(): boolean {
        return performance.now() - this.lastInteractionAt > 2500;
    }

    private zoomToNearest(type: "district" | "city" | "world"): void {
        const cam = this.scene.activeCamera as ArcRotateCamera;
        if (!cam) return;
        
        let targetPos = cam.target.clone();
        let targetRadius = 120;
        let nearestDist = Infinity;

        if (type === "world") {
            targetPos = Vector3.Zero();
            targetRadius = (cam.upperRadiusLimit ?? 800) * 0.8; 
            nearestDist = 0;
        } else if (type === "district") {
            for (const d of this.buildingManager.districts.values()) {
                const dist = Vector3.Distance(cam.globalPosition, d.mesh.position);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    targetPos = d.mesh.position.clone();
                }
            }
            targetRadius = 180;
        } else if (type === "city") {
            for (const d of this.buildingManager.districts.values()) {
                const dist = Vector3.Distance(cam.globalPosition, d.cityCenter);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    targetPos = d.cityCenter.clone();
                }
            }
            targetRadius = 400;
        }

        if (nearestDist === Infinity) return;
        this.animateCamera(targetPos, targetRadius);
    }

    public start(): void {
        this.engine.runRenderLoop(() => {
            this.renderFrameCount++;
            // Per-frame LOD -- cheaply toggle visibility based on zoom level
            const cameraStateChanged = this.lodManager.update(this.buildingManager.buildings, this.buildingManager.districts);
            if (cameraStateChanged) {
                this.markInteraction();
                this.blueVisibilityDirty = true;
            }

            // Animate traffic smoothly synchronized cleanly to the renderer delta loop
            const latestLayouts = (this as any).latestCityLayouts;
            if (this.trafficManager && latestLayouts) {
                // Ensure the active pool is culled seamlessly if LOD completely changed locally outside of 2sec telemetry loop
                const latestHighways = (this as any).latestHighwayLayouts;
                if (latestHighways && cameraStateChanged) {
                    this.trafficManager.syncPool(this.buildingManager.districts, this.lodManager.currentTier, latestLayouts, latestHighways);
                }
                const idle = this.isIdle();
                const shouldTickTraffic = !idle || (this.renderFrameCount % 3 === 0);
                if (shouldTickTraffic) {
                    const idleDeltaMultiplier = idle ? 3 : 1;
                    this.trafficManager.tick(this.engine.getDeltaTime() * idleDeltaMultiplier);
                }
            }

            const shouldSyncBlueVisibility =
                this.blueVisibilityDirty ||
                this.lastBlueSyncTier !== this.lodManager.currentTier ||
                !!this.hoveredTranslucentBuilding ||
                (this.selectedMesh?.metadata?.visualCategory === "blue");
            if (shouldSyncBlueVisibility) {
                this.syncBlueBuildingVisibility();
            }

            this.scene.render();
            
            if (this.renderFrameCount === 60) {
                // Log diagnostics after 1 second of rendering
                console.log("--- RENDER DIAGNOSTICS ---");
                console.log("Canvas Size:", this.canvas.width, "x", this.canvas.height);
                console.log("Canvas Client Size:", this.canvas.clientWidth, "x", this.canvas.clientHeight);
                console.log("Active Camera:", this.scene.activeCamera ? this.scene.activeCamera.name : "NONE");
                if (this.scene.activeCamera) {
                    console.log("Camera Position:", this.scene.activeCamera.globalPosition.toString());
                    console.log("Camera Target:", (this.scene.activeCamera as any).target.toString());
                }
                console.log("Total Meshes:", this.scene.meshes.length);
                const terrain = this.scene.getMeshByName("terrain");
                if (terrain) {
                    console.log("Terrain bounding box:", terrain.getBoundingInfo().boundingBox.centerWorld.toString());
                    console.log("Terrain visible:", terrain.isVisible);
                } else {
                    console.log("Terrain NOT FOUND");
                }
                console.log("--------------------------");
            }
        });
    }
}
