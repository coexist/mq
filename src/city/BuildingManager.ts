import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, DynamicTexture, Vector3 } from "@babylonjs/core";
import { CityLayoutData } from "../data/LayoutTypes";
import { BuildingFactory } from "./BuildingFactory";

export interface MeshWithCity {
    mesh: Mesh;
    cityCenter: Vector3;
}

export class BuildingManager {
    private _buildings: Map<string, MeshWithCity> = new Map();
    private _districts: Map<string, MeshWithCity> = new Map();
    private factory: BuildingFactory;
    private districtMaterial: StandardMaterial;

    public get buildings(): Map<string, MeshWithCity> { return this._buildings; }
    public get districts(): Map<string, MeshWithCity> { return this._districts; }

    constructor(private scene: Scene) {
        this.factory = new BuildingFactory(scene);
        this.districtMaterial = new StandardMaterial("district_mat", scene);
        this.districtMaterial.diffuseColor = new Color3(0.25, 0.25, 0.25);
        this.districtMaterial.specularColor = new Color3(0.05, 0.05, 0.05);
    }

    public updateFromLayout(cities: CityLayoutData[], skipBuildingDetails: boolean = false, visibleCityCenters?: Set<Vector3>): void {
        const activeQueueNames = new Set<string>();
        const activeDistrictNames = new Set<string>();

        for (const city of cities) {
            const cityCenter = city.center;
            for (const district of city.districts) {
                const districtId = `${city.clusterName}_${district.qmName}`;
                activeDistrictNames.add(districtId);
                
                let entry = this._districts.get(districtId);
                if (!entry) {
                    const mesh = MeshBuilder.CreateBox(districtId, {
                        width: district.dimensions.width,
                        height: district.dimensions.height,
                        depth: district.dimensions.depth
                    }, this.scene);
                    
                    const mat = new StandardMaterial(`mat_${districtId}`, this.scene);
                    mat.specularColor = new Color3(0.05, 0.05, 0.05);
                    
                    const pxScale = 32;
                    const texW = district.dimensions.width * pxScale;
                    const texH = district.dimensions.depth * pxScale;
                    const clampedTexW = Math.min(texW, 2048);
                    const clampedTexH = Math.min(texH, 2048);
                    
                    const tex = new DynamicTexture(`tex_${districtId}`, {width: clampedTexW, height: clampedTexH}, this.scene, false);
                    const ctx = tex.getContext();
                    
                    const spacingPx = 8 * pxScale; 
                    const paddingPx = 2 * pxScale; 
                    
                    ctx.fillStyle = "#151515"; 
                    ctx.fillRect(0, 0, texW, texH);
                    
                    const cols = Math.round((district.dimensions.width - 4) / 8);
                    const rows = Math.round((district.dimensions.depth - 4) / 8);
                    
                    for (let r=0; r<rows; r++) {
                        for (let c=0; c<cols; c++) {
                            const cellX = paddingPx + (c * spacingPx);
                            const cellY = paddingPx + (r * spacingPx);
                            const swSize = 6 * pxScale;
                            const offset = 1 * pxScale;
                            ctx.fillStyle = "#3a3a3a";
                            ctx.fillRect(cellX + offset, cellY + offset, swSize, swSize);
                            ctx.strokeStyle = "#222222";
                            ctx.lineWidth = 4;
                            ctx.strokeRect(cellX + offset, cellY + offset, swSize, swSize);
                        }
                    }
                    
                    ctx.strokeStyle = "#8b7500";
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
                    mesh.material = mat;
                    mesh.position = district.center.clone();
                    mesh.position.y += (district.dimensions.height / 2);
                    
                    entry = { mesh, cityCenter };
                    this._districts.set(districtId, entry);
                }

                for (const buildingData of district.buildings) {
                    activeQueueNames.add(buildingData.queueName);
                    const existingEntry = this._buildings.get(buildingData.queueName);
                    if (existingEntry) {
                        // Skip update if: in FAR LOD, or cluster is not currently visible
                        const isVisible = !visibleCityCenters || visibleCityCenters.has(cityCenter);
                        if (!skipBuildingDetails && isVisible) {
                            this.factory.updateBuilding(existingEntry.mesh, buildingData);
                        }
                    } else {
                        const newMesh = this.factory.createBuilding(buildingData);
                        this._buildings.set(buildingData.queueName, { mesh: newMesh, cityCenter });
                    }
                }
            }
        }

        for (const [queueName, entry] of this._buildings.entries()) {
            if (!activeQueueNames.has(queueName)) {
                entry.mesh.dispose();
                this._buildings.delete(queueName);
            }
        }
        
        for (const [distName, entry] of this._districts.entries()) {
            if (!activeDistrictNames.has(distName)) {
                entry.mesh.dispose();
                this._districts.delete(distName);
            }
        }
    }
}
