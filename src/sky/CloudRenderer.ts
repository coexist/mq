import {
    Animation,
    Color3,
    DynamicTexture,
    EasingFunction,
    Mesh,
    MeshBuilder,
    Scene,
    SineEase,
    StandardMaterial,
    Vector3
} from "@babylonjs/core";

function createCloudTexture(scene: Scene): DynamicTexture {
    const texture = new DynamicTexture("cloudTexture", { width: 512, height: 512 }, scene, true);
    const ctx = texture.getContext();

    ctx.clearRect(0, 0, 512, 512);

    const puffs = [
        { x: 170, y: 270, r: 110, a: 0.75 },
        { x: 265, y: 220, r: 130, a: 0.88 },
        { x: 350, y: 280, r: 105, a: 0.72 },
        { x: 245, y: 315, r: 120, a: 0.68 },
        { x: 110, y: 325, r: 70, a: 0.55 }
    ];

    for (const puff of puffs) {
        const grad = ctx.createRadialGradient(puff.x, puff.y, 0, puff.x, puff.y, puff.r);
        grad.addColorStop(0, `rgba(255,255,255,${puff.a})`);
        grad.addColorStop(0.45, `rgba(255,255,255,${puff.a * 0.65})`);
        grad.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y, puff.r, 0, Math.PI * 2);
        ctx.fill();
    }

    texture.update();
    return texture;
}

export function createCloudLayer(scene: Scene): void {
    const cloudTexture = createCloudTexture(scene);
    const cloudMaterial = new StandardMaterial("cloudMat", scene);
    cloudMaterial.diffuseTexture = cloudTexture;
    cloudMaterial.opacityTexture = cloudTexture;
    cloudMaterial.emissiveColor = new Color3(0.22, 0.24, 0.3);
    cloudMaterial.diffuseColor = new Color3(0.82, 0.86, 0.96);
    cloudMaterial.alpha = 0.82;
    cloudMaterial.backFaceCulling = false;
    cloudMaterial.disableLighting = true;
    cloudMaterial.useAlphaFromDiffuseTexture = true;

    const parent = MeshBuilder.CreateBox("cloudLayerRoot", { size: 1 }, scene);
    parent.isVisible = false;
    parent.isPickable = false;

    const cloudConfigs = [
        { position: new Vector3(-520, 290, -480), scale: 1.4, drift: 80, delay: 0 },
        { position: new Vector3(420, 315, -340), scale: 1.1, drift: 65, delay: 40 },
        { position: new Vector3(-180, 335, -620), scale: 1.7, drift: 95, delay: 85 },
        { position: new Vector3(610, 280, 60), scale: 1.2, drift: 55, delay: 110 },
        { position: new Vector3(-650, 305, 180), scale: 1.5, drift: 90, delay: 150 },
        { position: new Vector3(130, 350, 520), scale: 1.35, drift: 75, delay: 190 },
        { position: new Vector3(-360, 295, 470), scale: 1.05, drift: 60, delay: 230 }
    ];

    cloudConfigs.forEach((config, index) => {
        const cloud = MeshBuilder.CreatePlane(`cloud_${index}`, {
            width: 300,
            height: 150
        }, scene);
        cloud.parent = parent;
        cloud.material = cloudMaterial;
        cloud.billboardMode = Mesh.BILLBOARDMODE_ALL;
        cloud.position = config.position.clone();
        cloud.scaling.setAll(config.scale);
        cloud.isPickable = false;

        const anim = new Animation(
            `cloudDrift_${index}`,
            "position",
            30,
            Animation.ANIMATIONTYPE_VECTOR3,
            Animation.ANIMATIONLOOPMODE_CYCLE
        );

        anim.setKeys([
            { frame: 0, value: config.position.clone().add(new Vector3(-config.drift, 0, 0)) },
            { frame: config.delay + 360, value: config.position.clone().add(new Vector3(config.drift, 0, 0)) },
            { frame: config.delay + 720, value: config.position.clone().add(new Vector3(-config.drift, 0, 0)) }
        ]);

        const easing = new SineEase();
        easing.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT);
        anim.setEasingFunction(easing);

        cloud.animations = [anim];
        scene.beginAnimation(cloud, 0, config.delay + 720, true);
    });
}
