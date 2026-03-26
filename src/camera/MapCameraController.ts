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

    // Drastically improve z-buffer precision at distance by discarding microscopic near-clipping
    camera.minZ = 10.0;
    camera.maxZ = 15000.0;

    // Constraints to prevent disorienting free-fly
    camera.lowerRadiusLimit = 60;     // Zoom in limit — prevents clipping through geometry
    camera.upperRadiusLimit = 600;    // Zoom out limit (Bird's eye)

    camera.lowerBetaLimit = 0.1;               // Prevent going completely top-down
    camera.upperBetaLimit = (Math.PI / 2) - 0.1; // Prevent going below ground

    // Interpolate cinematic target shifting directly onto hovered raycast meshes continuously while zooming
    camera.zoomToMouseLocation = true;

    scene.onBeforeRenderObservable.add(() => {
        const currentRadius = Math.max(camera.radius, 1);
        camera.panningSensibility = 15000 / currentRadius;

        // Keep the camera eye above the ground plane even if the target gets
        // panned downward toward or below y=0.
        const minCameraHeight = 4;
        const minTargetY = minCameraHeight - (Math.cos(camera.beta) * camera.radius);
        if (camera.target.y < minTargetY) {
            camera.target.y = minTargetY;
        }
        
        // Higher wheelPrecision = slower zoom.
        // We want precision to be very low when zoomed out (fast) and extremely high when zoomed in (slow).
        // Reduced coefficients to make zoom noticeably faster overall
        camera.wheelPrecision = (500 / currentRadius) + (15000 / Math.pow(currentRadius, 2));
    });

    // Disable percentage logic, fall back to wheelPrecision
    camera.wheelDeltaPercentage = 0;
    return camera;
}
