import { Scene, MeshBuilder, StandardMaterial, Color3 } from "@babylonjs/core";

export function createOcean(scene: Scene): void {
    const size = 1000; // Larger than the terrain to stretch into the horizon

    const oceanPlane = MeshBuilder.CreateGround("ocean", {
        width: size,
        height: size,
        subdivisions: 2
    }, scene);

    oceanPlane.position.y = -2; // Slightly below terrain zero level

    const material = new StandardMaterial("oceanMat", scene);
    material.diffuseColor = new Color3(0.1, 0.3, 0.5); // Deep blue
    material.specularColor = new Color3(0.5, 0.5, 0.6); // Water-like shininess
    material.alpha = 0.9;
    
    // An emissive tint can give the water a glowing look at night
    material.emissiveColor = new Color3(0.02, 0.05, 0.1); 

    oceanPlane.material = material;
}
