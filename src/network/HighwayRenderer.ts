import { Scene, Mesh, MeshBuilder, Vector3, Color3, PBRMaterial, Curve3 } from "@babylonjs/core";
import { HighwayLayoutData } from "./ChannelMapper";

export class HighwayRenderer {
    private links = new Map<string, Mesh>();
    private materials = new Map<string, PBRMaterial>();

    constructor(private scene: Scene) {}

    public updateHighways(highways: HighwayLayoutData[]): void {
        const activeIds = new Set<string>();

        for (const hw of highways) {
            activeIds.add(hw.channelId);

            if (!this.links.has(hw.channelId)) {
                this.createHighway(hw);
            } else {
                this.updateHighwayState(this.links.get(hw.channelId)!, hw);
            }
        }

        // Cleanup
        for (const [id, mesh] of this.links.entries()) {
            if (!activeIds.has(id)) {
                mesh.dispose();
                this.links.delete(id);
            }
        }
    }

    private createHighway(hw: HighwayLayoutData): void {
        // Create an arced curve (bridge) between the two districts
        const distance = Vector3.Distance(hw.fromPos, hw.toPos);
        const midPoint = Vector3.Center(hw.fromPos, hw.toPos);
        
        // Arc gets higher if they are further away
        midPoint.y += Math.max(10, distance * 0.2); 

        const bezier = Curve3.CreateQuadraticBezier(hw.fromPos, midPoint, hw.toPos, 20);

        // We use a tube to simulate highway or data trunk
        const tube = MeshBuilder.CreateTube(hw.channelId, {
            path: bezier.getPoints(),
            radius: 0.2 + (hw.traffic * 1.5), // Width varies with traffic (0.2 to 1.7)
            updatable: true 
            // Note: updatable tubes need exact same number of points to alter path smoothly later
        }, this.scene);

        tube.metadata = {
            type: "channel",
            name: hw.name,
            status: hw.status,
            traffic: hw.traffic
        };

        this.updateHighwayState(tube, hw);
        this.links.set(hw.channelId, tube);
    }

    private updateHighwayState(mesh: Mesh, hw: HighwayLayoutData): void {
        let mat = this.materials.get(hw.status);
        if (!mat) {
            mat = new PBRMaterial(`hw_pbr_${hw.status}`, this.scene);
            
            let color = new Color3(1, 1, 1);
            if (hw.status === "RUNNING") color = new Color3(0.0, 0.8, 1.0); // Cool blue
            if (hw.status === "WARNING") color = new Color3(1.0, 0.6, 0.0); // Amber
            if (hw.status === "STOPPED" || hw.status === "ERROR") color = new Color3(1.0, 0.0, 0.0); // Red
            
            mat.albedoColor = new Color3(0.1, 0.1, 0.1);
            mat.metallic = 0.5;
            mat.roughness = 0.3;
            mat.emissiveColor = color;
            mat.emissiveIntensity = 2.0; // High intensity to interact with Bloom
            
            this.materials.set(hw.status, mat);
        }

        mesh.metadata = {
            type: "channel",
            name: hw.name,
            status: hw.status,
            traffic: hw.traffic
        };
        mesh.material = mat;
    }
}
