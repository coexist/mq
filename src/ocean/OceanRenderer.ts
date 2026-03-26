import { Scene, MeshBuilder, StandardMaterial, Color3, Mesh } from "@babylonjs/core";

export function createOcean(scene: Scene): void {
    // Use a disc (circle) with many segments so the ocean edge is round, not square.
    const oceanDisc = MeshBuilder.CreateDisc("ocean", {
        radius: 2000,        // Large enough to extend well beyond the island
        tessellation: 128,   // Smooth circular edge
        sideOrientation: Mesh.DOUBLESIDE
    }, scene);

    // Disc is created vertically by default — rotate flat
    oceanDisc.rotation.x = Math.PI / 2;
    oceanDisc.position.y = -2; // Slightly below terrain zero level

    const material = new StandardMaterial("oceanMat", scene);
    material.diffuseColor = new Color3(0.1, 0.3, 0.5);  // Deep blue
    material.specularColor = new Color3(0.5, 0.5, 0.6); // Water-like shininess
    material.alpha = 0.9;

    // Emissive tint gives the water a glowing look at night
    material.emissiveColor = new Color3(0.02, 0.05, 0.1);
    material.backFaceCulling = false; // Show both sides after rotation

    oceanDisc.material = material;
}
