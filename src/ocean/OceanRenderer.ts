import { Scene, MeshBuilder, StandardMaterial, Color3, Mesh, Animation, FresnelParameters } from "@babylonjs/core";

export function createOcean(scene: Scene): void {
    // Create a massive disc for the infinite ocean plane
    const oceanDisc = MeshBuilder.CreateDisc("ocean", {
        radius: 100000,
        tessellation: 64,
        sideOrientation: Mesh.DOUBLESIDE
    }, scene);

    // Rotate flat
    oceanDisc.rotation.x = Math.PI / 2;
    oceanDisc.position.y = -2;

    const material = new StandardMaterial("oceanMat", scene);
    
    // Deep dark ocean base
    material.diffuseColor = new Color3(0.04, 0.10, 0.18);
    material.specularColor = new Color3(0.6, 0.65, 0.7);
    material.specularPower = 128;
    material.alpha = 0.92;
    
    // Emissive tint for nighttime glow
    material.emissiveColor = new Color3(0.02, 0.06, 0.12);
    material.backFaceCulling = false;

    // Fresnel effect: edges glow brighter simulating real water reflections
    material.reflectionFresnelParameters = new FresnelParameters();
    material.reflectionFresnelParameters.bias = 0.1;
    material.reflectionFresnelParameters.power = 2;
    material.reflectionFresnelParameters.leftColor = new Color3(0.15, 0.25, 0.4); // reflective at glancing angle
    material.reflectionFresnelParameters.rightColor = new Color3(0.0, 0.0, 0.0);  // transparent at direct angle

    material.emissiveFresnelParameters = new FresnelParameters();
    material.emissiveFresnelParameters.bias = 0.3;
    material.emissiveFresnelParameters.power = 3;
    material.emissiveFresnelParameters.leftColor = new Color3(0.08, 0.15, 0.25);
    material.emissiveFresnelParameters.rightColor = new Color3(0.0, 0.0, 0.0);

    oceanDisc.material = material;

    // Subtle wave animation — gently bob the entire ocean plane up and down
    const waveAnim = new Animation("oceanWave", "position.y", 30,
        Animation.ANIMATIONTYPE_FLOAT,
        Animation.ANIMATIONLOOPMODE_CYCLE
    );
    waveAnim.setKeys([
        { frame: 0, value: -2.0 },
        { frame: 90, value: -1.5 },
        { frame: 180, value: -2.0 },
        { frame: 270, value: -2.3 },
        { frame: 360, value: -2.0 },
    ]);
    oceanDisc.animations = [waveAnim];
    scene.beginAnimation(oceanDisc, 0, 360, true);
}
