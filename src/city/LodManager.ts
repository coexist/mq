import { Scene, ArcRotateCamera, Vector3, Mesh, StandardMaterial, Color3 } from "@babylonjs/core";

/**
 * LOD (Level of Detail) Manager
 *
 * Three quality tiers based on camera radius:
 *  FAR   (> 300) : Solid-colour block material (no PBR/window textures)
 *  MEDIUM (150-300): Nearby clusters full PBR, far clusters use block material
 *  CLOSE  (< 150) : Full PBR everywhere
 *
 * Transitions are smoothed by animating `mesh.visibility` 0 → 1 on every tier
 * change, so buildings fade-in rather than popping.  The fade runs for
 * TRANSITION_FRAMES frames (~0.5s at 60fps) and then goes idle.
 */
export class LodManager {
    private camera: ArcRotateCamera;

    private readonly FAR_THRESHOLD         = 800;
    private readonly MED_THRESHOLD         = 150;
    // Cluster cull distances per tier
    private readonly MED_CULL_DISTANCE     = 850; // show clusters within this range in MEDIUM
    private readonly CLOSE_CULL_DISTANCE   = 400; // show clusters within this range in CLOSE

    /** Set of cityCenter positions (by reference) that are currently visible. Used by BuildingManager. */
    public visibleCityCenters: Set<Vector3> = new Set();

    // Camera-change detection (skip full scan when camera is stationary)
    private lastRadius = -1;
    private lastTarget = new Vector3(-99999, -99999, -99999);
    private readonly RADIUS_EPSILON = 5;
    private readonly TARGET_EPSILON = 10;

    // Exposed so App.ts can skip PBR data updates in the data loop
    public currentTier: "FAR" | "MEDIUM" | "CLOSE" = "FAR";

    // Transition fade state
    private readonly TRANSITION_FRAMES = 20; // ≈ 0.33s at 60fps
    private transitionAlpha   = 1.0;          // current fade progress (0 = invisible, 1 = opaque)
    private transitionActive  = false;
    // meshes that are currently fading IN (just had their material restored or swapped)
    private fadingMeshes: Mesh[] = [];

    private lodMaterials: Map<string, StandardMaterial> = new Map();

    constructor(private scene: Scene) {
        this.camera = scene.activeCamera as ArcRotateCamera;
        this.buildLodMaterials();
    }

    private buildLodMaterials(): void {
        const defs: Array<{ key: string; color: Color3; emissive: Color3 }> = [
            { key: "blue",   color: new Color3(0.08, 0.22, 0.58), emissive: new Color3(0.18, 0.42, 0.95) },
            { key: "yellow", color: new Color3(0.6, 0.48, 0.08), emissive: new Color3(1.0, 0.9, 0.28) },
            { key: "orange", color: new Color3(0.62, 0.28, 0.04), emissive: new Color3(1.0, 0.52, 0.12) },
            { key: "red",    color: new Color3(0.55, 0.08, 0.08), emissive: new Color3(1.0, 0.18, 0.14) },
        ];
        for (const def of defs) {
            const mat = new StandardMaterial(`lod_${def.key}`, this.scene);
            mat.diffuseColor = def.color;
            mat.emissiveColor = def.emissive.scale(0.3);
            mat.specularColor = new Color3(0.1, 0.1, 0.1);
            this.lodMaterials.set(def.key, mat);
        }
    }

    private getLodMaterial(mesh: Mesh): StandardMaterial {
        const capacity = Math.max(1, mesh.metadata?.capacity ?? 1);
        const depth = mesh.metadata?.depth ?? 0;
        const fillRatio = depth / capacity;

        if (fillRatio >= 0.9) return this.lodMaterials.get("red")!;
        if (fillRatio >= 0.5) return this.lodMaterials.get("orange")!;
        if (fillRatio >= 0.05) return this.lodMaterials.get("yellow")!;
        return this.lodMaterials.get("blue")!;
    }

    /** Switch to LOD block material (saves original for restore). */
    private applyLod(mesh: Mesh): void {
        if (!mesh.metadata._originalMaterial) {
            mesh.metadata._originalMaterial = mesh.material;
        }
        mesh.material = this.getLodMaterial(mesh);
        mesh.isVisible = true;
    }

    /** Restore full-detail PBR material and register mesh for fade-in. */
    private restoreFull(mesh: Mesh, collectFade: boolean): void {
        const hadLod = !!mesh.metadata?._originalMaterial;
        if (hadLod) {
            mesh.material = mesh.metadata._originalMaterial;
            mesh.metadata._originalMaterial = null;
            if (collectFade) {
                mesh.visibility = 0;
                this.fadingMeshes.push(mesh);
            }
        }
        mesh.isVisible = true;
    }

    /**
     * Call every frame.  Two phases:
     * 1. Camera-change detection (cheap — exits early when camera is still)
     * 2. Fade tick (runs for TRANSITION_FRAMES frames after any tier change)
     */
    public update(
        buildings: Map<string, { mesh: Mesh; cityCenter: Vector3 }>,
        districts: Map<string, { mesh: Mesh; cityCenter: Vector3 }>
    ): boolean {
        if (!this.camera) return false;

        let cameraStateChanged = false;

        const radius = this.camera.radius;
        const target = this.camera.target;

        // ── Phase 1: Camera-change detection ────────────────────────────────
        const radiusMoved = Math.abs(radius - this.lastRadius) > this.RADIUS_EPSILON;
        const targetMoved = Vector3.Distance(target, this.lastTarget) > this.TARGET_EPSILON;

        if (radiusMoved || targetMoved) {
            cameraStateChanged = true;
            this.lastRadius = radius;
            this.lastTarget = target.clone();

            const prevTier = this.currentTier;

            if (radius > this.FAR_THRESHOLD) {
                this.currentTier = "FAR";
                this.visibleCityCenters.clear();
                for (const b of buildings.values()) this.applyLod(b.mesh);
                for (const d of districts.values()) d.mesh.isVisible = true;

            } else if (radius > this.MED_THRESHOLD) {
                this.currentTier = "MEDIUM";
                const tierChanged = prevTier !== "MEDIUM";
                if (tierChanged) this.beginFade();

                this.visibleCityCenters.clear();
                for (const b of buildings.values()) {
                    const dist = Vector3.Distance(b.cityCenter, target);
                    if (dist < this.MED_CULL_DISTANCE) {
                        this.restoreFull(b.mesh, tierChanged);
                        this.visibleCityCenters.add(b.cityCenter);
                    } else {
                        this.applyLod(b.mesh);
                    }
                }
                for (const d of districts.values()) {
                    const dist = Vector3.Distance(d.cityCenter, target);
                    d.mesh.isVisible = dist < this.MED_CULL_DISTANCE + 100;
                }

            } else {
                this.currentTier = "CLOSE";
                const tierChanged = prevTier !== "CLOSE";
                if (tierChanged) this.beginFade();

                // Even in close zoom: only render the cluster(s) near the camera target.
                // Hiding far clusters drops draw calls from 5000 to ~300-800.
                this.visibleCityCenters.clear();
                for (const b of buildings.values()) {
                    const dist = Vector3.Distance(b.cityCenter, target);
                    if (dist < this.CLOSE_CULL_DISTANCE) {
                        this.restoreFull(b.mesh, tierChanged);
                        this.visibleCityCenters.add(b.cityCenter);
                    } else {
                        // Hide far buildings completely in close view — they're off screen anyway
                        b.mesh.isVisible = false;
                    }
                }
                for (const d of districts.values()) {
                    const dist = Vector3.Distance(d.cityCenter, target);
                    d.mesh.isVisible = dist < this.CLOSE_CULL_DISTANCE + 100;
                }
            }
        }

        // ── Phase 2: Fade tick ───────────────────────────────────────────────
        if (this.transitionActive) {
            this.transitionAlpha = Math.min(1.0, this.transitionAlpha + (1.0 / this.TRANSITION_FRAMES));
            // Smooth ease-out: emphasise the tail of the fade
            const eased = 1 - Math.pow(1 - this.transitionAlpha, 2);
            for (const m of this.fadingMeshes) m.visibility = eased;
            if (this.transitionAlpha >= 1.0) {
                // Finished — restore full opacity and clear list
                for (const m of this.fadingMeshes) m.visibility = 1;
                this.fadingMeshes = [];
                this.transitionActive = false;
            }
        }

        return cameraStateChanged;
    }

    private beginFade(): void {
        // Reset any previous in-progress fade
        for (const m of this.fadingMeshes) m.visibility = 1;
        this.fadingMeshes = [];
        this.transitionAlpha = 0;
        this.transitionActive = true;
    }
}
