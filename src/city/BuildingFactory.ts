import { Scene, Mesh, MeshBuilder, PBRMaterial, Color3, Vector3, DynamicTexture } from "@babylonjs/core";
import { BuildingLayoutData } from "../data/LayoutTypes";

export class BuildingFactory {
    // Shared PBR material configuration cache
    private materials = new Map<string, PBRMaterial>();

    constructor(private scene: Scene) {}

    public createBuilding(data: BuildingLayoutData): Mesh {
        // Size mapping
        // Height = clamped log10 capacity scale to allow dramatic differences without going crazy high
        const minHeight = 2;
        const maxHeight = 40;
        const scaleFactor = 10;
        const calcHeight = Math.log10(Math.max(10, data.capacity)) * scaleFactor - 10;
        const height = Math.max(minHeight, Math.min(maxHeight, calcHeight));
        
        // Footprint variation based on hash of name
        const hash = data.queueName.split('').reduce((a, b) => { a = ((a << 5) - a) + b.charCodeAt(0); return a & a }, 0);
        const width = 2 + (Math.abs(hash) % 3);
        const depthParam = 2 + ((Math.abs(hash) >> 1) % 3);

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
            parentQm: data.parentQm
        };

        this.applyDataVisuals(building, data);

        return building;
    }

    public updateBuilding(mesh: Mesh, data: BuildingLayoutData): void {
        mesh.metadata = {
            type: "queue",
            name: data.queueName,
            capacity: data.capacity,
            depth: data.depth,
            age: data.age,
            parentQm: data.parentQm
        };
        this.applyDataVisuals(mesh, data);
    }

    private applyDataVisuals(mesh: Mesh, data: BuildingLayoutData): void {
        // Age -> color thresholds
        let color = new Color3(0.2, 0.6, 1.0); // Cool blue (< 300s)
        let statusKey = "blue";
        if (data.age > 1800) {
            color = new Color3(1, 0, 0); // Red
            statusKey = "red";
        } else if (data.age > 300) {
            color = new Color3(1, 0.6, 0); // Amber
            statusKey = "amber";
        }

        // Depth -> emissive intensity / window coverage
        const fillRatio = Math.min(1.0, data.depth / Math.max(1, data.capacity));
        
        // Cache materials to save performance. We'll quantize fillRatio to 10 buckets
        const fillBucket = Math.floor(fillRatio * 10);
        const matKey = `bldg_pbr_${statusKey}_${fillBucket}`;

        let material = this.materials.get(matKey);
        
        if (!material) {
            material = new PBRMaterial(matKey, this.scene);
            
            // Glass Skyscraper look
            material.albedoColor = new Color3(0.05, 0.05, 0.05); // Dark building
            material.metallic = 0.8; // Highly metallic/reflective
            material.roughness = 0.2; // Smooth glass
            material.environmentIntensity = 0.5;

            // Generate procedural window grid texture
            const texSize = 512;
            const tex = new DynamicTexture(`tex_${matKey}`, texSize, this.scene, false);
            const ctx = tex.getContext();
            
            // Background (dark glass)
            ctx.fillStyle = "#000000";
            ctx.fillRect(0, 0, texSize, texSize);
            
            const cols = 8;
            const rows = 32;
            const winW = texSize / cols;
            const winH = texSize / rows;
            const marginX = winW * 0.25;
            const marginY = winH * 0.3;
            
            // Draw window rectangles
            ctx.fillStyle = color.toHexString();
            const activeRows = Math.round((fillBucket / 10) * rows);
            
            for (let r = 0; r < rows; r++) {
                // In canvas, y=0 is top. We fill from bottom (r = rows-1) upwards.
                if (r >= rows - activeRows) {
                    for (let c = 0; c < cols; c++) {
                         // Add a tiny random chance for a window to be off to look organic
                         if (Math.random() > 0.1) {
                             ctx.fillRect(
                                 c * winW + marginX, 
                                 r * winH + marginY, 
                                 winW - (marginX * 2), 
                                 winH - (marginY * 2)
                             );
                         }
                    }
                } else {
                    // Dim, inactive windows
                    ctx.fillStyle = "#111111";
                    for (let c = 0; c < cols; c++) {
                        ctx.fillRect(
                            c * winW + marginX, 
                            r * winH + marginY, 
                            winW - (marginX * 2), 
                            winH - (marginY * 2)
                        );
                    }
                    ctx.fillStyle = color.toHexString(); // restore emissive color
                }
            }
            tex.update();
            
            material.emissiveTexture = tex;
            material.emissiveColor = new Color3(1, 1, 1); // Texture dictates actual color
            material.emissiveIntensity = 2.0; // Bloom multiplier

            this.materials.set(matKey, material);
        }

        mesh.material = material;
    }
}

// Helper block to avoid manual matrix if we just use bounding boxes, but creating it with height and setting Y is fine.
