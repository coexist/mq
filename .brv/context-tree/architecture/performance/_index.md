---
children_hash: f3543373cd2da47675a12ad5cad3499e86189e8a11665fe2e0a16f2232baf150
compression_ratio: 0.3922588099364529
condensation_order: 1
covers: [idle_optimizations/_index.md, per_frame_optimization.md, topology_refresh/_index.md, traffic_manager_optimization/_index.md]
covers_token_total: 1731
summary_level: d1
token_count: 679
type: summary
---
# Structural Summary: Performance Optimization Overview

This summary synthesizes performance-critical architectural decisions across idle state management, per-frame execution, topology synchronization, and traffic rendering.

## Idle Throttling and Visual Optimizations
Focuses on resource reduction during application inactivity.
*   **Idle Detection:** Triggers after 2500ms of inactivity in `src/app/App.ts`.
*   **Rendering Pipeline:** Throttles samples (4 to 1) and reduces bloom weight (0.8 to 0.45).
*   **Telemetry:** Shifts polling from 2s to 8s intervals.
*   **Key Files:** `src/scene/createScene.ts`, `src/city/BuildingManager.ts`.
*   *Reference:* `idle_throttling_and_visual_optimizations.md`.

## Per-Frame Optimization
Concentrates on reducing CPU overhead during active periods, especially when the camera is stationary.
*   **Throttling:** Traffic pool updates and `LabelManager` visibility checks are throttled to every 6 frames or camera movement > 8 world units (via `src/ui/LabelManager.ts`).
*   **State Detection:** `LodManager.update` and `TrafficManager.syncPool` now rely on a `cameraStateChanged` flag to prevent redundant calculations.
*   *Reference:* `per_frame_optimization.md`.

## Topology Refresh and Polling Optimization
Implements mechanism-level render bypassing to minimize intensive layout recalculations.
*   **Change Detection:** Uses fingerprint-based hashing in `src/data/TopologyLoader.ts` to identify state changes. Matching hashes trigger a no-op render path.
*   **Polling:** Fixed 30000ms interval for global client-side stability.
*   **Thresholds:** Defines telemetry sensitivity for Hotspots (10), Fires (3), and Elevated queues (55).
*   *Reference:* `topology_refresh_and_polling_optimization.md`.

## Traffic Manager Optimization
Targets garbage collection (GC) and animation performance through strict memory management.
*   **Allocation Strategy:** Prohibits object instantiation (`Vector3`) in hot loops. Requires usage of `*ToRef` methods and preallocated scratch buffers to eliminate per-frame GC.
*   **Coordinate Integrity:** Prevents spawn position corruption by utilizing distinct scratch vectors for independent calculation flows.
*   **Key Files:** `src/city/TrafficManager.ts`.
*   *Reference:* `traffic_manager_optimization.md`, `traffic_manager_performance_optimization.md`.

## Core Architectural Guidelines
*   **Hot Loop Constraints:** Never instantiate new objects in `tick()` or `sync()` cycles.
*   **Memory Management:** Use class-level scratch buffers for all vector/math operations.
*   **State-Driven Execution:** Leverage camera movement thresholds and fingerprint hashes to bypass expensive visual/layout updates whenever possible.