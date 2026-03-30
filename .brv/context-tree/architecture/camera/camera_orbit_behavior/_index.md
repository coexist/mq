---
children_hash: 3f93f4415b7a38896acafe79447ccc2aa06fa8c0c7492448d5f26238764cbd17
compression_ratio: 0.7065217391304348
condensation_order: 0
covers: [camera_orbit_behavior.md]
covers_token_total: 368
summary_level: d0
token_count: 260
type: summary
---
# Camera Orbit Behavior Summary

The Camera Orbit Behavior (documented in `camera_orbit_behavior.md`) implements a viewport-centered navigation system within the `MapCameraController.ts` module. This architecture utilizes `ArcRotateCamera` updated via `onBeforeRenderObservable` to provide focus-aware navigation.

## Key Mechanisms
*   **Viewport-Centered Orbiting**: The system detects active rotation via `inertialAlphaOffset` and `inertialBetaOffset` thresholds. It performs raycasting against visible geometry or a ground plane (y=0) intersection to determine the orbit target.
*   **Target Lerping**: The camera target smoothly interpolates to the picked point, preventing visual disorientation.
*   **Constraints**: Camera eye height is strictly clamped to a `minCameraHeight` of 4 units relative to the ground.

## Dependencies and Integration
*   The system relies on Babylon.js core picking and raycasting.
*   For further architectural details regarding ground constraints, see `architecture/camera/camera_ground_clearance.md`.