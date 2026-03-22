import { Engine, Scene, HemisphericLight, Vector3, Color3 } from "@babylonjs/core";
import { createMainScene } from "../scene/createScene";
import { TopologyLoader } from "../data/TopologyLoader";
import { BuildingManager } from "../city/BuildingManager";
import { HighwayRenderer } from "../network/HighwayRenderer";
import { layoutWorld } from "../world/WorldLayout";
import { mapChannelsToHighways } from "../network/ChannelMapper";
import { Overlay } from "../ui/Overlay";
import { LabelManager } from "../ui/LabelManager"; // <--- Add import

export class App {
    private engine: Engine;
    private scene: Scene;
    private loader: TopologyLoader;
    private buildingManager: BuildingManager;
    private highwayRenderer: HighwayRenderer;
    private labelManager: LabelManager; // <--- Add field

    constructor(private canvas: HTMLCanvasElement) {
        this.engine = new Engine(canvas, true);
        this.scene = createMainScene(this.engine, this.canvas);

        const light = new HemisphericLight("globalLight", new Vector3(0, 1, 0), this.scene);
        light.intensity = 0.6;
        light.specular = new Color3(0.2, 0.2, 0.2);

        this.loader = new TopologyLoader();
        this.buildingManager = new BuildingManager(this.scene);
        this.highwayRenderer = new HighwayRenderer(this.scene);
        this.labelManager = new LabelManager(this.scene); // <--- Setup manager
        const overlay = new Overlay();
        
        this.engine.resize();

        window.addEventListener("resize", () => {
            if (this.engine) {
                this.engine.resize();
            }
        });

        // Setup interaction
        this.scene.onPointerMove = () => {
            const hit = this.scene.pick(this.scene.pointerX, this.scene.pointerY);
            if (hit && hit.pickedMesh && hit.pickedMesh.metadata) {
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
                overlay.showEntityInfo("<div style='color:#888; font-style:italic;'>Hover an entity...</div>");
            }
        };

        // Trigger updates
        this.startDataLoop(overlay);
    }

    private async startDataLoop(overlay: Overlay) {
        // Initial load
        this.updateWorld(overlay);

        // Simulate 2 second interval updates
        setInterval(() => {
            this.updateWorld(overlay);
        }, 2000);
    }

    private updateWorld(overlay: Overlay) {
        const data = this.loader.getMockData();
        
        // Update overlay
        overlay.updateTimestamp(data.timestamp);

        // 1. Calculate Layout
        const cityLayouts = layoutWorld(data.clusters);
        const highwayLayouts = mapChannelsToHighways(data.channels, cityLayouts);

        // 2. Render UI/3D
        this.buildingManager.updateFromLayout(cityLayouts);
        this.highwayRenderer.updateHighways(highwayLayouts);
        this.labelManager.updateLabels(cityLayouts); // <--- Update labels
    }

    public start(): void {
        let frameCount = 0;
        this.engine.runRenderLoop(() => {
            this.scene.render();
            
            frameCount++;
            if (frameCount === 60) {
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
