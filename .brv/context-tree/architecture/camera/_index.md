---
children_hash: 8782d7123d6aa1b66151aa2170955772ac707dc0e5b6f2b31954e1ce97895d54
compression_ratio: 0.6710310965630114
condensation_order: 1
covers: [camera_ground_clearance.md, camera_orbit_behavior/_index.md]
covers_token_total: 611
summary_level: d1
token_count: 410
type: summary
---
# Camera Navigation and Orbit Architecture

The camera system, centered around `src/camera/MapCameraController.ts`, provides a viewport-aware navigation architecture using Babylon.js `ArcRotateCamera`. It is composed of two primary functional areas: viewport-centered orbital behavior and ground-clearance constraint management.

## Camera Orbit Behavior
Documented in `camera_orbit_behavior.md`, this system maintains focus during navigation through:
* **Viewport-Centered Navigation**: Uses `inertialAlphaOffset` and `inertialBetaOffset` to detect rotation, with raycasting against visible geometry or the ground plane (y=0) to dynamically set the orbit target.
* **Smooth Interpolation**: Employs target lerping to ensure fluid camera movement toward picked points.
* **System Integration**: Updates are managed via `onBeforeRenderObservable` to ensure consistent per-frame response.

## Camera Ground Clearance
Documented in `camera_ground_clearance.md`, this module adds essential safety constraints to the orbit system:
* **Constraint Mechanism**: Implements a per-frame clamp to prevent the camera target from dipping below ground level.
* **Mathematical Enforcement**: Uses the formula `minTargetY = minCameraHeight - cos(beta)*radius` to calculate the minimum allowed height, ensuring a `minCameraHeight` of 4 units.
* **Implementation**: The logic is integrated directly into `MapCameraController.ts` to enforce height limits regardless of user input.

For further exploration, see `architecture/camera/camera_orbit_behavior/` for navigation logic and `architecture/camera/camera_ground_clearance.md` for ground-clamping details.