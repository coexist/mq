import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, DynamicTexture } from "@babylonjs/core";
import { CityLayoutData } from "../data/LayoutTypes";
import { BuildingFactory } from "./BuildingFactory";

export class BuildingManager {
    private buildings: Map<string, Mesh> = new Map();
    private districts: Map<string, Mesh> = new Map();
    private factory: BuildingFactory;
    private districtMaterial: StandardMaterial;

    constructor(private scene: Scene) {
        this.factory = new BuildingFactory(scene);
        this.districtMaterial = new StandardMaterial("district_mat", scene);
        this.districtMaterial.diffuseColor = new Color3(0.25, 0.25, 0.25);
        this.districtMaterial.specularColor = new Color3(0.05, 0.05, 0.05);
    }

    public updateFromLayout(cities: CityLayoutData[]): void {
        const activeQueueNames = new Set<string>();
        const activeDistrictNames = new Set<string>();

        // Iterate layout data
        for (const city of cities) {
            for (const district of city.districts) {
                const districtId = `${city.clusterName}_${district.qmName}`;
                activeDistrictNames.add(districtId);
                
                // Spawn or update district foundation
                let existingDistrict = this.districts.get(districtId);
                if (!existingDistrict) {
                    existingDistrict = MeshBuilder.CreateBox(districtId, {
                        width: district.dimensions.width,
                        height: district.dimensions.height,
                        depth: district.dimensions.depth
                    }, this.scene);
                    
                    // Generate a custom street texture for this specific district
                    const mat = new StandardMaterial(`mat_${districtId}`, this.scene);
                    mat.specularColor = new Color3(0.05, 0.05, 0.05);
                    
                    const pxScale = 32;
                    const texW = district.dimensions.width * pxScale;
                    const texH = district.dimensions.depth * pxScale;
                    // Prevent giant textures if dimension gets crazy
                    const clampedTexW = Math.min(texW, 2048);
                    const clampedTexH = Math.min(texH, 2048);
                    
                    const tex = new DynamicTexture(`tex_${districtId}`, {width: clampedTexW, height: clampedTexH}, this.scene, false);
                    const ctx = tex.getContext();
                    
                    const spacingPx = 8 * pxScale; 
                    const paddingPx = 2 * pxScale; 
                    
                    // Background: Dark Asphalt
                    ctx.fillStyle = "#151515"; 
                    ctx.fillRect(0, 0, texW, texH);
                    
                    // Draw sidewalks
                    const cols = Math.round((district.dimensions.width - 4) / 8);
                    const rows = Math.round((district.dimensions.depth - 4) / 8);
                    
                    for (let r=0; r<rows; r++) {
                        for (let c=0; c<cols; c++) {
                            const cellX = paddingPx + (c * spacingPx);
                            const cellY = paddingPx + (r * spacingPx);
                            
                            // Sidewalk: leaves 1 unit of street on each side
                            const swSize = 6 * pxScale;
                            const offset = 1 * pxScale;
                            
                            ctx.fillStyle = "#3a3a3a"; // Concrete
                            ctx.fillRect(cellX + offset, cellY + offset, swSize, swSize);
                            
                            // Sidewalk border for depth
                            ctx.strokeStyle = "#222222";
                            ctx.lineWidth = 4;
                            ctx.strokeRect(cellX + offset, cellY + offset, swSize, swSize);
                        }
                    }
                    
                    // Draw yellow dashed lane lines
                    ctx.strokeStyle = "#8b7500"; // Dark Goldenrod
                    ctx.lineWidth = 3;
                    ctx.setLineDash([12, 12]);
                    ctx.beginPath();
                    
                    for (let r=0; r<=rows; r++) {
                        const lineY = paddingPx + (r * spacingPx);
                        ctx.moveTo(0, lineY);
                        ctx.lineTo(texW, lineY);
                    }
                    
                    for (let c=0; c<=cols; c++) {
                        const lineX = paddingPx + (c * spacingPx);
                        ctx.moveTo(lineX, 0);
                        ctx.lineTo(lineX, texH);
                    }
                    
                    ctx.stroke();
                    tex.update();
                    
                    mat.diffuseTexture = tex;
                    existingDistrict.material = mat;
                    
                    // Elevates the concrete block slightly off the terrain to prevent Z-fighting
                    existingDistrict.position = district.center.clone();
                    existingDistrict.position.y += (district.dimensions.height / 2);
                    
                    this.districts.set(districtId, existingDistrict);
                }

                for (const buildingData of district.buildings) {
                    activeQueueNames.add(buildingData.queueName);

                    const existingBuilding = this.buildings.get(buildingData.queueName);
                    if (existingBuilding) {
                        // Update
                        this.factory.updateBuilding(existingBuilding, buildingData);
                    } else {
                        // Create
                        const newBuilding = this.factory.createBuilding(buildingData);
                        this.buildings.set(buildingData.queueName, newBuilding);
                    }
                }
            }
        }

        // Cleanup removed queues
        for (const [queueName, mesh] of this.buildings.entries()) {
            if (!activeQueueNames.has(queueName)) {
                mesh.dispose();
                this.buildings.delete(queueName);
            }
        }
        
        // Cleanup removed districts
        for (const [distName, mesh] of this.districts.entries()) {
            if (!activeDistrictNames.has(distName)) {
                mesh.dispose();
                this.districts.delete(distName);
            }
        }
    }
}
