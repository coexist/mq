import { Scene, MeshBuilder, StandardMaterial, Color3, VertexBuffer, Mesh, VertexData } from "@babylonjs/core";
import { createNoise2D } from "simplex-noise";

// Create a single noise instance for the whole app session
const noise2D = createNoise2D();

export function getElevationAt(x: number, z: number, size: number = 500): number {
    const maxDistance = size / 2;
    
    // Calculate distance from center to create falloff
    const dist = Math.sqrt(x * x + z * z);
    const normalizedDist = Math.min(1.0, dist / maxDistance);
    
    // Island falloff function (1 in center, 0 at edge)
    let falloff = 1.0 - normalizedDist;
    falloff = falloff * falloff * (3.0 - 2.0 * falloff);

    // Calculate noise. 
    // Frequency scales inversely with size so larger islands have larger, sprawling hills rather than noisy spikes
    let noiseVal = 0;
    let amplitude = 18;
    let frequency = 0.004 * (500 / size);

    for (let octave = 0; octave < 4; octave++) {
        noiseVal += noise2D(x * frequency, z * frequency) * amplitude;
        amplitude *= 0.45;
        frequency *= 2.1;
    }

    let elevation = (12 + noiseVal) * falloff;
    
    // Terracing/Stepping function to create flat building areas
    const terraceHeight = 4.0;
    const h = elevation / terraceHeight;
    const f = h - Math.floor(h);
    // smooth interpolation
    const smoothF = f * f * (3 - 2 * f);
    elevation = (Math.floor(h) + smoothF) * terraceHeight;

    // Push edges further down to ensure ocean surrounds it
    if (normalizedDist > 0.75) {
        elevation -= (normalizedDist - 0.75) * 60;
    }
    
    return elevation;
}

export function generateTerrain(scene: Scene, size: number = 500): Mesh | null {
    // Inversely scale subdivisions with terrain size:
    // small island (500) → 400 subdivisions (high resolution)
    // large island (2000+) → ~100 subdivisions (still smooth at scale)
    const subdivisions = Math.max(100, Math.min(400, Math.round(400 * (500 / size))));

    const ground = MeshBuilder.CreateGround("terrain", {
        width: size,
        height: size,
        subdivisions: subdivisions,
        updatable: true
    }, scene);
    
    const positions = ground.getVerticesData(VertexBuffer.PositionKind);
    if (!positions) return null;

    const colors: number[] = [];

    for (let i = 0; i < positions.length; i += 3) {
        const x = positions[i];
        const z = positions[i + 2];
        
        const elevation = getElevationAt(x, z, size);
        positions[i + 1] = elevation;

        // Color mapping based on elevation
        let r, g, b;
        if (elevation < 1.0) {
            // Beach/Sand
            r = 0.76; g = 0.70; b = 0.50;
        } else if (elevation < 8.0) {
            // Lowland grass
            r = 0.25; g = 0.35; b = 0.20;
        } else if (elevation < 18.0) {
            // Highland grass/rock
            r = 0.20; g = 0.30; b = 0.18;
        } else {
            // High Rock/Snow
            r = 0.4; g = 0.4; b = 0.45;
        }

        // Add some noise to the color
        const colorNoise = (noise2D(x * 0.1, z * 0.1) * 0.05);
        colors.push(r + colorNoise, g + colorNoise, b + colorNoise, 1.0);
    }

    ground.updateVerticesData(VertexBuffer.PositionKind, positions);
    ground.setVerticesData(VertexBuffer.ColorKind, colors);
    
    const indices = ground.getIndices();
    if (indices) {
        const normals: number[] = [];
        VertexData.ComputeNormals(positions, indices, normals);
        ground.updateVerticesData(VertexBuffer.NormalKind, normals);
    }

    // Terrain Material with vertex colors
    const material = new StandardMaterial("terrainMat", scene);
    material.specularColor = new Color3(0.02, 0.02, 0.02); // Very low specularity
    ground.material = material;
    
    return ground;
}
