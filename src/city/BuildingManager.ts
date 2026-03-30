import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, DynamicTexture, Vector3 } from "@babylonjs/core";
import { CityLayoutData } from "../data/LayoutTypes";
import { BuildingFactory } from "./BuildingFactory";

export interface MeshWithCity {
    mesh: Mesh;
    cityCenter: Vector3;
}

interface DistrictBaseVisual {
    slab: Mesh;
    slabMaterial: StandardMaterial;
    borderMaterial: StandardMaterial;
    borderMeshes: Mesh[];
}

export class BuildingManager {
    private _buildings: Map<string, MeshWithCity> = new Map();
    private _districts: Map<string, MeshWithCity> = new Map();
    private _clusters: Map<string, MeshWithCity> = new Map();
    private factory: BuildingFactory;
    private districtMaterial: StandardMaterial;
    private districtBaseVisuals: Map<string, DistrictBaseVisual> = new Map();

    public get buildings(): Map<string, MeshWithCity> { return this._buildings; }
    public get districts(): Map<string, MeshWithCity> { return this._districts; }
    public get clusters(): Map<string, MeshWithCity> { return this._clusters; }

    constructor(private scene: Scene) {
        this.factory = new BuildingFactory(scene);
        this.districtMaterial = new StandardMaterial("district_mat", scene);
        this.districtMaterial.diffuseColor = new Color3(0.25, 0.25, 0.25);
        this.districtMaterial.specularColor = new Color3(0.05, 0.05, 0.05);
    }

    public updateFromLayout(cities: CityLayoutData[], skipBuildingDetails: boolean = false, visibleCityCenters?: Set<Vector3>): void {
        const activeQueueNames = new Set<string>();
        const activeDistrictNames = new Set<string>();
        const activeClusterNames = new Set<string>();

        for (const city of cities) {
            const cityCenter = city.center;
            
            const clusterId = `cluster_${city.clusterName}`;
            activeClusterNames.add(clusterId);
            
            let clusterEntry = this._clusters.get(clusterId);
            if (!clusterEntry) {
                // Return cluster base to an invisible hitbox proxy 
                const mesh = MeshBuilder.CreateDisc(clusterId, { radius: 150, tessellation: 16 }, this.scene);
                mesh.rotation.x = Math.PI / 2;
                mesh.isVisible = false;
                mesh.isPickable = true;
                
                mesh.position = new Vector3(cityCenter.x, cityCenter.y + 0.5, cityCenter.z);
                
                mesh.metadata = { type: "cluster", position: cityCenter.clone() };
                clusterEntry = { mesh, cityCenter };
                this._clusters.set(clusterId, clusterEntry);
            } else {
                clusterEntry.mesh.position = new Vector3(cityCenter.x, cityCenter.y + 0.5, cityCenter.z);
            }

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
                    
                    const maxScaleW = 4096 / district.dimensions.width;
                    const maxScaleH = 4096 / district.dimensions.depth;
                    const pxScale = Math.min(32, maxScaleW, maxScaleH); // dynamically locks resolution safely
                    
                    const texW = Math.round(district.dimensions.width * pxScale);
                    const texH = Math.round(district.dimensions.depth * pxScale);
                    
                    const tex = new DynamicTexture(`tex_${districtId}`, {width: texW, height: texH}, this.scene, false);
                    const ctx = tex.getContext();
                    
                    const spacingPx = 6 * pxScale; 
                    const paddingPx = 2 * pxScale; 
                    
                    ctx.fillStyle = "#151515"; 
                    ctx.fillRect(0, 0, texW, texH);
                    
                    const cols = Math.round((district.dimensions.width - 4) / 6);
                    const rows = Math.round((district.dimensions.depth - 4) / 6);
                    
                    for (let r=0; r<rows; r++) {
                        for (let c=0; c<cols; c++) {
                            const cellX = paddingPx + (c * spacingPx);
                            const cellY = paddingPx + (r * spacingPx);
                            const swSize = 3 * pxScale; // slightly narrower visual grid square
                            const offset = 1.5 * pxScale;
                            ctx.fillStyle = "#3a3a3a";
                            ctx.fillRect(cellX + offset, cellY + offset, swSize, swSize);
                            ctx.strokeStyle = "#222222";
                            ctx.lineWidth = 2;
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
                    mat.alpha = 0.88;
                    mesh.material = mat;
                    mesh.position = district.center.clone();
                    mesh.position.y += (district.dimensions.height / 2);
                    mesh.metadata = {
                        type: "district",
                        cityCenter: cityCenter.clone(),
                        qmName: district.qmName,
                        cpuUsagePercent: district.cpuUsagePercent,
                        memoryUsagePercent: district.memoryUsagePercent
                    };
                    
                    // Add secondary geometric concrete slab tightly bound under the queue manager
                    // Extending deep underground acting as a huge levelling plateau
                    const slab = MeshBuilder.CreateBox(districtId + "_slab", {
                        width: district.dimensions.width + 4,
                        height: 30, // massive deep concrete pillar
                        depth: district.dimensions.depth + 4
                    }, this.scene);
                    const slabMat = new StandardMaterial(`mat_${districtId}_slab`, this.scene);
                    slabMat.diffuseColor = new Color3(0.4, 0.42, 0.45); 
                    slabMat.specularColor = new Color3(0.05, 0.05, 0.05);
                    slab.material = slabMat;
                    slab.parent = mesh;
                    slab.position.y = -(district.dimensions.height / 2) - 15 + 0.1;  
                    slab.metadata = { type: "district", cityCenter: cityCenter.clone() };

                    const borderMaterial = new StandardMaterial(`mat_${districtId}_border`, this.scene);
                    borderMaterial.specularColor = new Color3(0.05, 0.05, 0.05);
                    borderMaterial.emissiveColor = new Color3(0, 0, 0);

                    const borderHeight = 1.4;
                    const borderThickness = 1.4;
                    const borderY = 15 - (borderHeight / 2);
                    const borderMeshes = [
                        MeshBuilder.CreateBox(`${districtId}_border_north`, { width: district.dimensions.width + 5.2, height: borderHeight, depth: borderThickness }, this.scene),
                        MeshBuilder.CreateBox(`${districtId}_border_south`, { width: district.dimensions.width + 5.2, height: borderHeight, depth: borderThickness }, this.scene),
                        MeshBuilder.CreateBox(`${districtId}_border_east`, { width: borderThickness, height: borderHeight, depth: district.dimensions.depth + 5.2 }, this.scene),
                        MeshBuilder.CreateBox(`${districtId}_border_west`, { width: borderThickness, height: borderHeight, depth: district.dimensions.depth + 5.2 }, this.scene)
                    ];

                    borderMeshes[0].position.set(0, borderY, (district.dimensions.depth / 2) + 2.0);
                    borderMeshes[1].position.set(0, borderY, -(district.dimensions.depth / 2) - 2.0);
                    borderMeshes[2].position.set((district.dimensions.width / 2) + 2.0, borderY, 0);
                    borderMeshes[3].position.set(-(district.dimensions.width / 2) - 2.0, borderY, 0);

                    for (const border of borderMeshes) {
                        border.parent = slab;
                        border.material = borderMaterial;
                        border.isPickable = false;
                    }

                    this.districtBaseVisuals.set(districtId, {
                        slab,
                        slabMaterial: slabMat,
                        borderMaterial,
                        borderMeshes
                    });

                    this.applyDistrictTelemetryVisuals(districtId, district.cpuUsagePercent, district.memoryUsagePercent);

                    entry = { mesh, cityCenter };
                    this._districts.set(districtId, entry);
                } else {
                    entry.mesh.metadata = {
                        ...entry.mesh.metadata,
                        qmName: district.qmName,
                        cpuUsagePercent: district.cpuUsagePercent,
                        memoryUsagePercent: district.memoryUsagePercent
                    };
                    this.applyDistrictTelemetryVisuals(districtId, district.cpuUsagePercent, district.memoryUsagePercent);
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
                const baseVisual = this.districtBaseVisuals.get(distName);
                if (baseVisual) {
                    baseVisual.borderMeshes.forEach((mesh) => mesh.dispose());
                    this.districtBaseVisuals.delete(distName);
                }
                entry.mesh.dispose();
                this._districts.delete(distName);
            }
        }
        
        for (const [clusterName, entry] of this._clusters.entries()) {
            if (!activeClusterNames.has(clusterName)) {
                entry.mesh.dispose();
                this._clusters.delete(clusterName);
            }
        }
    }

    private applyDistrictTelemetryVisuals(districtId: string, cpuUsagePercent: number, memoryUsagePercent: number): void {
        const baseVisual = this.districtBaseVisuals.get(districtId);
        if (!baseVisual) return;

        const cpuColor = this.getCpuColor(cpuUsagePercent / 100);
        const memoryColor = this.getMemoryColor(memoryUsagePercent / 100);

        baseVisual.slabMaterial.diffuseColor = cpuColor.scale(0.75);
        baseVisual.slabMaterial.emissiveColor = cpuColor.scale(0.18 + ((cpuUsagePercent / 100) * 0.22));
        baseVisual.slabMaterial.alpha = 1;

        baseVisual.borderMaterial.diffuseColor = memoryColor;
        baseVisual.borderMaterial.emissiveColor = memoryColor.scale(0.3 + ((memoryUsagePercent / 100) * 0.45));
    }

    private getCpuColor(cpuRatio: number): Color3 {
        if (cpuRatio >= 0.9) return new Color3(1.0, 0.2, 0.14);
        if (cpuRatio >= 0.65) return new Color3(1.0, 0.58, 0.18);
        if (cpuRatio >= 0.35) return new Color3(0.95, 0.86, 0.52);
        return new Color3(0.72, 0.76, 0.82);
    }

    private getMemoryColor(memoryRatio: number): Color3 {
        if (memoryRatio >= 0.9) return new Color3(0.98, 0.28, 0.62);
        if (memoryRatio >= 0.65) return new Color3(0.7, 0.34, 1.0);
        if (memoryRatio >= 0.35) return new Color3(0.24, 0.64, 1.0);
        return new Color3(0.22, 0.9, 0.95);
    }
}
