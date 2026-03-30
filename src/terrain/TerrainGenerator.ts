import { Scene, MeshBuilder, StandardMaterial, Color3, VertexBuffer, Mesh, VertexData } from "@babylonjs/core";
import { createNoise2D } from "simplex-noise";
import { CityLayoutData } from "../data/LayoutTypes";

// Create noise instances for the whole app session
const noise2D = createNoise2D();
const colorNoise2D = createNoise2D();
const patchNoise2D = createNoise2D();

export function getElevationAt(x: number, z: number, size: number = 500, cityLayouts?: CityLayoutData[]): number {
    const maxDistance = size / 2;
    
    const dist = Math.sqrt(x * x + z * z);
    const normalizedDist = Math.min(1.0, dist / maxDistance);
    
    let falloff = 1.0 - normalizedDist;
    falloff = falloff * falloff * (3.0 - 2.0 * falloff);

    let noiseVal = 0;
    let amplitude = 18;
    let frequency = 0.004 * (500 / size);

    for (let octave = 0; octave < 4; octave++) {
        noiseVal += noise2D(x * frequency, z * frequency) * amplitude;
        amplitude *= 0.45;
        frequency *= 2.1;
    }

    let elevation = (12 + noiseVal) * falloff;
    
    const terraceHeight = 4.0;
    const h = elevation / terraceHeight;
    const f = h - Math.floor(h);
    const smoothF = f * f * (3 - 2 * f);
    elevation = (Math.floor(h) + smoothF) * terraceHeight;

    if (normalizedDist > 0.75) {
        elevation -= (normalizedDist - 0.75) * 60;
    }
    
    if (cityLayouts) {
        for (const city of cityLayouts) {
            for (const district of city.districts) {
                const minX = district.center.x - district.dimensions.width / 2;
                const maxX = district.center.x + district.dimensions.width / 2;
                const minZ = district.center.z - district.dimensions.depth / 2;
                const maxZ = district.center.z + district.dimensions.depth / 2;
                
                const margin = 32; 
                if (x >= minX - margin && x <= maxX + margin && z >= minZ - margin && z <= maxZ + margin) {
                    const targetE = district.center.y - 0.5;
                    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
                        elevation = targetE;
                    } else {
                        let distToEdge = 0;
                        if (x < minX) distToEdge = Math.max(distToEdge, minX - x);
                        else if (x > maxX) distToEdge = Math.max(distToEdge, x - maxX);
                        if (z < minZ) distToEdge = Math.max(distToEdge, minZ - z);
                        else if (z > maxZ) distToEdge = Math.max(distToEdge, z - maxZ);
                        
                        let blend = 1.0 - (distToEdge / margin);
                        blend = blend * blend * (3.0 - 2.0 * blend);
                        elevation = (elevation * (1.0 - blend)) + (targetE * blend);
                    }
                }
            }
        }
    }
    
    return elevation;
}

// Smooth interpolation helper
function smoothstep(edge0: number, edge1: number, x: number): number {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
}

// Biome color palette — each defined as [r, g, b]
const BIOME = {
    deepWater:  [0.06, 0.12, 0.22],
    shallows:   [0.10, 0.22, 0.35],
    wetSand:    [0.55, 0.50, 0.38],
    drySand:    [0.72, 0.66, 0.48],
    lowGrass:   [0.18, 0.30, 0.12],
    midGrass:   [0.14, 0.26, 0.10],
    highland:   [0.22, 0.24, 0.16],
    rock:       [0.32, 0.30, 0.28],
    highRock:   [0.38, 0.36, 0.34],
};

function lerpColor(a: number[], b: number[], t: number): [number, number, number] {
    return [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t,
        a[2] + (b[2] - a[2]) * t,
    ];
}

function getBiomeColor(elevation: number, slope: number, x: number, z: number): [number, number, number] {
    const patch = patchNoise2D(x * 0.03, z * 0.03);
    const detail = colorNoise2D(x * 0.12, z * 0.12) * 0.08;

    let color: [number, number, number];

    if (elevation < -3.0) {
        color = BIOME.deepWater as [number, number, number];
    } else if (elevation < 0.0) {
        const t = smoothstep(-3.0, 0.0, elevation);
        color = lerpColor(BIOME.deepWater, BIOME.shallows, t);
    } else if (elevation < 1.0) {
        const t = smoothstep(0.0, 1.0, elevation);
        color = lerpColor(BIOME.shallows, BIOME.wetSand, t);
    } else if (elevation < 2.5) {
        const t = smoothstep(1.0, 2.5, elevation);
        color = lerpColor(BIOME.wetSand, BIOME.drySand, t);
    } else if (elevation < 5.0) {
        const t = smoothstep(2.5, 5.0, elevation);
        color = lerpColor(BIOME.drySand, BIOME.lowGrass, t);
    } else if (elevation < 10.0) {
        const t = smoothstep(5.0, 10.0, elevation);
        const grassMix = patch > 0.1 ? BIOME.midGrass : BIOME.lowGrass;
        color = lerpColor(BIOME.lowGrass, grassMix, t);
    } else if (elevation < 16.0) {
        const t = smoothstep(10.0, 16.0, elevation);
        color = lerpColor(BIOME.midGrass, BIOME.highland, t);
    } else if (elevation < 22.0) {
        const t = smoothstep(16.0, 22.0, elevation);
        color = lerpColor(BIOME.highland, BIOME.rock, t);
    } else {
        const t = Math.min(1, smoothstep(22.0, 30.0, elevation));
        color = lerpColor(BIOME.rock, BIOME.highRock, t);
    }

    // Slope-based rocky patches: steep slopes get rocky regardless of elevation
    if (slope > 0.4 && elevation > 2.0) {
        const rockBlend = smoothstep(0.4, 0.8, slope);
        color = lerpColor(color, BIOME.rock, rockBlend * 0.7);
    }

    // Apply fine-grain color noise for natural variation
    return [
        Math.max(0, Math.min(1, color[0] + detail)),
        Math.max(0, Math.min(1, color[1] + detail * 0.8)),
        Math.max(0, Math.min(1, color[2] + detail * 0.6)),
    ];
}

export function generateTerrain(scene: Scene, size: number = 500, cityLayouts?: CityLayoutData[]): Mesh | null {
    const subdivisions = Math.max(100, Math.min(400, Math.round(400 * (500 / size))));

    const ground = MeshBuilder.CreateGround("terrain", {
        width: size,
        height: size,
        subdivisions: subdivisions,
        updatable: true
    }, scene);
    
    const positions = ground.getVerticesData(VertexBuffer.PositionKind);
    if (!positions) return null;

    // First pass: set elevation
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const z = positions[i + 2];
        positions[i + 1] = getElevationAt(x, z, size, cityLayouts);
    }
    ground.updateVerticesData(VertexBuffer.PositionKind, positions);

    // Circularize and compute normals
    const indices = ground.getIndices();
    if (!indices) return null;
    
    const newIndices: number[] = [];
    const maxRadius = size / 2;
    
    for (let i = 0; i < indices.length; i += 3) {
        const v1 = indices[i], v2 = indices[i+1], v3 = indices[i+2];
        const x1 = positions[v1 * 3], z1 = positions[v1 * 3 + 2];
        const x2 = positions[v2 * 3], z2 = positions[v2 * 3 + 2];
        const x3 = positions[v3 * 3], z3 = positions[v3 * 3 + 2];
        
        const dist1 = Math.sqrt(x1*x1 + z1*z1);
        const dist2 = Math.sqrt(x2*x2 + z2*z2);
        const dist3 = Math.sqrt(x3*x3 + z3*z3);
        
        if (dist1 <= maxRadius * 0.98 || dist2 <= maxRadius * 0.98 || dist3 <= maxRadius * 0.98) {
            newIndices.push(v1, v2, v3);
        }
    }
    ground.setIndices(newIndices);

    const normals: number[] = [];
    VertexData.ComputeNormals(positions, newIndices, normals);
    ground.updateVerticesData(VertexBuffer.NormalKind, normals);

    // Second pass: color using normals for slope + biome gradients
    const colors: number[] = [];
    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const elevation = positions[i + 1];
        const z = positions[i + 2];
        
        const ny = normals[i + 1];
        const slope = 1.0 - Math.abs(ny); // 0 = flat, 1 = cliff

        const [r, g, b] = getBiomeColor(elevation, slope, x, z);
        colors.push(r, g, b, 1.0);
    }
    ground.setVerticesData(VertexBuffer.ColorKind, colors);

    // Terrain Material
    const material = new StandardMaterial("terrainMat", scene);
    material.specularColor = new Color3(0.03, 0.03, 0.03);
    material.roughness = 1.0;
    ground.material = material;
    
    return ground;
}
