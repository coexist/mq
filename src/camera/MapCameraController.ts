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
    const pointerInput = camera.inputs.attached.pointers as {
        buttons?: number[];
        angularSensibilityX?: number;
        angularSensibilityY?: number;
    } | undefined;
    if (pointerInput) {
        // Disable Babylon's built-in mouse dragging so we can map left-drag
        // to pan and Ctrl+left-drag to rotate explicitly.
        pointerInput.buttons = [];
    }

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

    const angularSensibilityX = pointerInput?.angularSensibilityX ?? 1000;
    const angularSensibilityY = pointerInput?.angularSensibilityY ?? 1000;
    let activePointerId: number | null = null;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let dragMode: "pan" | "rotate" | null = null;

    const endDrag = () => {
        activePointerId = null;
        dragMode = null;
    };

    canvas.addEventListener("pointerdown", (event) => {
        if (event.button !== 0) {
            return;
        }

        activePointerId = event.pointerId;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        dragMode = event.ctrlKey ? "rotate" : "pan";
        canvas.setPointerCapture(event.pointerId);
        event.preventDefault();
    });

    canvas.addEventListener("pointermove", (event) => {
        if (activePointerId !== event.pointerId || !dragMode) {
            return;
        }

        const offsetX = event.clientX - lastPointerX;
        const offsetY = event.clientY - lastPointerY;
        lastPointerX = event.clientX;
        lastPointerY = event.clientY;
        dragMode = event.ctrlKey ? "rotate" : "pan";

        if (dragMode === "pan") {
            camera.inertialPanningX += -offsetX / Math.max(camera.panningSensibility, 1);
            camera.inertialPanningY += offsetY / Math.max(camera.panningSensibility, 1);
        } else {
            camera.inertialAlphaOffset -= offsetX / angularSensibilityX;
            camera.inertialBetaOffset -= offsetY / angularSensibilityY;
        }

        event.preventDefault();
    });

    canvas.addEventListener("pointerup", (event) => {
        if (activePointerId !== event.pointerId) {
            return;
        }

        if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
        endDrag();
    });

    canvas.addEventListener("pointercancel", (event) => {
        if (activePointerId !== event.pointerId) {
            return;
        }

        if (canvas.hasPointerCapture(event.pointerId)) {
            canvas.releasePointerCapture(event.pointerId);
        }
        endDrag();
    });

    window.addEventListener("blur", endDrag);

    scene.onBeforeRenderObservable.add(() => {
        const currentRadius = Math.max(camera.radius, 1);
        camera.panningSensibility = 15000 / currentRadius;

        const orbiting =
            Math.abs(camera.inertialAlphaOffset) > 0.0001 ||
            Math.abs(camera.inertialBetaOffset) > 0.0001;

        if (orbiting) {
            const centerX = scene.getEngine().getRenderWidth() * 0.5;
            const centerY = scene.getEngine().getRenderHeight() * 0.5;
            const pick = scene.pick(
                centerX,
                centerY,
                (mesh) => mesh.isPickable && mesh.isVisible
            );

            let nextTarget: Vector3 | null = null;
            if (pick?.hit && pick.pickedPoint) {
                nextTarget = pick.pickedPoint;
            } else {
                const ray = scene.createPickingRay(centerX, centerY, null, camera);
                if (Math.abs(ray.direction.y) > 0.0001) {
                    const distanceToGround = -ray.origin.y / ray.direction.y;
                    if (distanceToGround > 0) {
                        nextTarget = ray.origin.add(ray.direction.scale(distanceToGround));
                    }
                }
            }

            if (nextTarget) {
                camera.target = Vector3.Lerp(camera.target, nextTarget, 0.18);
            }
        }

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
