import { Scene, ArcRotateCamera, Vector3 } from "@babylonjs/core";

export function setupMapCamera(scene: Scene, canvas: HTMLCanvasElement): ArcRotateCamera {
    // ArcRotateCamera is perfect for a Map/Dashboard feel.
    // We aim it roughly at the center of the world.
    const camera = new ArcRotateCamera(
        "mapCamera",
        Math.PI / 4,       // alpha (rotation around Y)
        Math.PI / 4,       // beta (angle from Y axis)
        300,               // radius (distance from target)
        Vector3.Zero(),    // target
        scene
    );

    // Attach controls
    camera.attachControl(canvas, true);

    // Constraints to prevent disorienting free-fly
    camera.lowerRadiusLimit = 20;     // Zoom in limit
    camera.upperRadiusLimit = 600;    // Zoom out limit (Bird's eye)

    camera.lowerBetaLimit = 0.1;               // Prevent going completely top-down
    camera.upperBetaLimit = (Math.PI / 2) - 0.1; // Prevent going below ground

    // Panning constraints (Optional: can limit how far they can drag the map)
    camera.panningSensibility = 50;

    // Smoothness and acceleration. 
    // wheelDeltaPercentage provides logarithmic zooming (faster when zoomed out, slower when zoomed in)
    camera.wheelDeltaPercentage = 0.05;
    return camera;
}
