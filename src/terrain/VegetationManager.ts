import { Scene, MeshBuilder, StandardMaterial, Color3, Mesh, Matrix } from "@babylonjs/core";
import { createNoise2D } from "simplex-noise";
import { getElevationAt } from "../terrain/TerrainGenerator";
import { CityLayoutData } from "../data/LayoutTypes";

const vegNoise = createNoise2D();

export class VegetationManager {

    constructor(private scene: Scene) {}

    public populate(worldSize: number, cityLayouts: CityLayoutData[]): void {
        this.scatterTrees(worldSize, cityLayouts);
        this.scatterRocks(worldSize, cityLayouts);
    }

    private isInsideCity(x: number, z: number, cityLayouts: CityLayoutData[], padding: number = 20): boolean {
        for (const city of cityLayouts) {
            for (const district of city.districts) {
                const hw = district.dimensions.width / 2 + padding;
                const hd = district.dimensions.depth / 2 + padding;
                if (Math.abs(x - district.center.x) < hw && Math.abs(z - district.center.z) < hd) {
                    return true;
                }
            }
        }
        return false;
    }

    private scatterTrees(worldSize: number, cityLayouts: CityLayoutData[]): void {
        // Create a low-poly tree prototype: cone trunk + sphere foliage
        const trunk = MeshBuilder.CreateCylinder("treeTrunk", {
            height: 2.5,
            diameterTop: 0.3,
            diameterBottom: 0.6,
            tessellation: 6
        }, this.scene);
        const trunkMat = new StandardMaterial("trunkMat", this.scene);
        trunkMat.diffuseColor = new Color3(0.30, 0.20, 0.10);
        trunkMat.specularColor = Color3.Black();
        trunk.material = trunkMat;

        const foliage = MeshBuilder.CreateSphere("treeFoliage", {
            diameter: 3.0,
            segments: 4
        }, this.scene);
        foliage.position.y = 2.5;
        const foliageMat = new StandardMaterial("foliageMat", this.scene);
        foliageMat.diffuseColor = new Color3(0.12, 0.28, 0.08);
        foliageMat.specularColor = Color3.Black();
        foliageMat.emissiveColor = new Color3(0.01, 0.03, 0.01);
        foliage.material = foliageMat;

        // Merge trunk + foliage into a single mesh for instancing
        const treeMesh = Mesh.MergeMeshes([trunk, foliage], true, true, undefined, false, true);
        if (!treeMesh) return;
        treeMesh.isVisible = false;
        treeMesh.name = "treePrototype";

        // Scatter trees using noise-based density
        const halfWorld = worldSize / 2;
        const step = 12; // spacing between potential tree positions
        const matrices: Matrix[] = [];

        for (let x = -halfWorld; x < halfWorld; x += step) {
            for (let z = -halfWorld; z < halfWorld; z += step) {
                // Only place within circular island
                const distFromCenter = Math.sqrt(x * x + z * z);
                if (distFromCenter > halfWorld * 0.88) continue;

                // Skip city areas
                if (this.isInsideCity(x, z, cityLayouts)) continue;

                const elevation = getElevationAt(x, z, worldSize, cityLayouts);
                
                // Only place trees in grass/highland zones (elevation 3-20)
                if (elevation < 3.0 || elevation > 20.0) continue;

                // Noise-based density — not every cell gets a tree
                const density = vegNoise(x * 0.02, z * 0.02);
                if (density < 0.15) continue;

                // Random offset within cell for organic feel
                const ox = vegNoise(x * 0.5, z * 0.1) * 4;
                const oz = vegNoise(x * 0.1, z * 0.5) * 4;
                const px = x + ox;
                const pz = z + oz;
                
                const py = getElevationAt(px, pz, worldSize, cityLayouts);
                if (py < 3.0) continue;

                // Random scale
                const scale = 0.6 + Math.abs(vegNoise(px * 0.3, pz * 0.3)) * 1.2;
                const rotY = vegNoise(px * 0.7, pz * 0.7) * Math.PI * 2;

                // Apply rotation
                const rotMatrix = Matrix.RotationY(rotY);
                const scaleMatrix = Matrix.Scaling(scale, scale, scale);
                const transMatrix = Matrix.Translation(px, py, pz);
                const finalMatrix = scaleMatrix.multiply(rotMatrix).multiply(transMatrix);

                matrices.push(finalMatrix);
            }
        }

        if (matrices.length > 0) {
            treeMesh.thinInstanceAdd(matrices);
            treeMesh.isVisible = true;
            console.log(`Scattered ${matrices.length} trees across the island`);
        }
    }

    private scatterRocks(worldSize: number, cityLayouts: CityLayoutData[]): void {
        // Create a low-poly rock prototype
        const rock = MeshBuilder.CreatePolyhedron("rockProto", {
            type: 1, // icosahedron 
            size: 1.0
        }, this.scene);
        const rockMat = new StandardMaterial("rockMat", this.scene);
        rockMat.diffuseColor = new Color3(0.35, 0.33, 0.30);
        rockMat.specularColor = new Color3(0.05, 0.05, 0.05);
        rock.material = rockMat;
        rock.isVisible = false;

        const halfWorld = worldSize / 2;
        const step = 18;
        const matrices: Matrix[] = [];

        for (let x = -halfWorld; x < halfWorld; x += step) {
            for (let z = -halfWorld; z < halfWorld; z += step) {
                const distFromCenter = Math.sqrt(x * x + z * z);
                if (distFromCenter > halfWorld * 0.90) continue;

                if (this.isInsideCity(x, z, cityLayouts, 25)) continue;

                const elevation = getElevationAt(x, z, worldSize, cityLayouts);
                
                // Rocks appear in highlands and rocky areas (elevation 8+) or beaches (0.5 - 2)
                const isHighland = elevation > 8.0 && elevation < 25.0;
                const isBeach = elevation > 0.5 && elevation < 2.0;
                if (!isHighland && !isBeach) continue;

                // Noise-based density
                const density = vegNoise(x * 0.04 + 100, z * 0.04 + 100);
                if (density < 0.3) continue;

                const ox = vegNoise(x * 0.6 + 50, z * 0.2 + 50) * 5;
                const oz = vegNoise(x * 0.2 + 50, z * 0.6 + 50) * 5;
                const px = x + ox;
                const pz = z + oz;
                const py = getElevationAt(px, pz, worldSize, cityLayouts);

                // Scale rocks differently based on biome
                const baseScale = isBeach ? 0.3 : 0.6;
                const scale = baseScale + Math.abs(vegNoise(px * 0.4 + 20, pz * 0.4 + 20)) * 1.0;

                const rotX = vegNoise(px * 0.8, pz * 0.3) * 0.4;
                const rotY = vegNoise(px * 0.3, pz * 0.8) * Math.PI * 2;
                const rotZ = vegNoise(px * 0.5, pz * 0.5) * 0.3;

                // Build transform matrix with full rotation
                const scaleM = Matrix.Scaling(scale * 1.3, scale * 0.7, scale);
                const rotM = Matrix.RotationYawPitchRoll(rotY, rotX, rotZ);
                const transM = Matrix.Translation(px, py - 0.3, pz);
                const finalMatrix = scaleM.multiply(rotM).multiply(transM);

                matrices.push(finalMatrix);
            }
        }

        if (matrices.length > 0) {
            rock.thinInstanceAdd(matrices);
            rock.isVisible = true;
            console.log(`Scattered ${matrices.length} rocks across the island`);
        }
    }
}
