import { Engine, Scene, Color4, DirectionalLight, Vector3, HemisphericLight, DefaultRenderingPipeline, Color3 } from "@babylonjs/core";
import { setupMapCamera } from "../camera/MapCameraController";
import { createOcean } from "../ocean/OceanRenderer";
import { createCloudLayer } from "../sky/CloudRenderer";

export function createMainScene(engine: Engine, canvas: HTMLCanvasElement): Scene {
    const scene = new Scene(engine);
    // Dark dusk/night background (midnight blue)
    scene.clearColor = new Color4(0.02, 0.05, 0.1, 1);

    // Setup camera
    const camera = setupMapCamera(scene, canvas);

    // Setup lighting
    // Low intensity ambient fill
    const ambientLight = new HemisphericLight("ambientLight", new Vector3(0, 1, 0), scene);
    ambientLight.intensity = 0.2;
    ambientLight.groundColor = new Color3(0.05, 0.05, 0.1);

    // Main moonlight/dusk directional light
    const dirLight = new DirectionalLight("dirLight", new Vector3(-1, -1, -0.5), scene);
    dirLight.intensity = 0.8;
    dirLight.diffuse = new Color3(0.8, 0.8, 1.0); // Cool bluish moonlight
    
    // Setup Post Processing (Bloom)
    const pipeline = new DefaultRenderingPipeline("defaultPipeline", true, scene, [camera]);
    pipeline.samples = 1;
    pipeline.fxaaEnabled = true;

    // Enable Bloom for emissive materials
    pipeline.bloomEnabled = true;
    pipeline.bloomThreshold = 0.6; // Only highly emissive things glow
    pipeline.bloomWeight = 0.45;

    // Create ocean first
    createOcean(scene);
    createCloudLayer(scene);

    // Terrain is generated dynamically in App.ts after layout is calculated

    return scene;
}
