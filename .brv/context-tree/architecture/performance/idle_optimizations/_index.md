---
children_hash: 568d4f3484c6415b34d0614d0979dd379c65c17866586799298bf5279ba9bdbf
compression_ratio: 0.9149560117302052
condensation_order: 0
covers: [idle_throttling_and_visual_optimizations.md]
covers_token_total: 341
summary_level: d0
token_count: 312
type: summary
---
# Structural Summary: Idle Throttling and Visual Optimizations

This entry details performance improvements implemented to reduce GPU load and system resource utilization when the application enters an idle state.

## Core Architectural Decisions
*   **Idle Threshold:** The system triggers idle-state optimizations after 2500ms of inactivity.
*   **Rendering Pipeline:** Reduced pipeline samples from 4 to 1 and decreased bloom weight from 0.8 to 0.45.
*   **Telemetry:** Implemented adaptive polling, shifting from 2s intervals during active use to 8s intervals during idle.
*   **Visual Overdraw:** Optimized district road-surface alpha to 0.88 to mitigate overdraw impacts.

## Key Files
*   `src/scene/createScene.ts`: Contains core render loop management.
*   `src/app/App.ts`: orchestrates state transitions and input monitoring.
*   `src/city/BuildingManager.ts`: Manages building-level visual complexity adjustments.

## Dependencies and Requirements
*   Requires `performance.now()` and `engine.getDeltaTime()` for accurate idle detection and loop throttling.

For further technical specifics, including implementation details of the render loop throttling, refer to the full documentation in `idle_throttling_and_visual_optimizations.md`.