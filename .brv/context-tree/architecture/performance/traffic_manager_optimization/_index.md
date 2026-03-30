---
children_hash: 91e6e9d22b144000d0deb92fb8c09cd51520a5560ae99ddbfd8459627838dcf8
compression_ratio: 0.6678614097968937
condensation_order: 0
covers: [traffic_manager_optimization.md, traffic_manager_performance_optimization.md]
covers_token_total: 837
summary_level: d0
token_count: 559
type: summary
---
# Traffic Manager Performance and Optimization Overview

This domain focuses on critical performance improvements and bug fixes within the Traffic Manager system, primarily targeting garbage collection (GC) overhead and visual regression issues.

## Core Architectural Decisions
- **Vector Allocation Strategy**: To eliminate per-frame GC cycles in hot animation loops, all Vector3 operations must utilize preallocated class-level or instance-level scratch buffers.
- **In-place Updates**: Operations must strictly adhere to the use of Babylon.js `*ToRef` methods (e.g., `addToRef`, `subtractToRef`, `LerpToRef`) to perform calculations in-place, avoiding object creation.
- **Idle Rendering Management**: Rendering cadence and traffic throttling are managed by the `App.ts` idle detection system, currently set to a 2500ms inactivity threshold with a 3rd-frame update cadence for idle traffic.

## Key System Components and Files
- **src/city/TrafficManager.ts**: Primary controller for vehicle animation in city districts and highway connectors. Refactored to include distinct reusable temporary vectors for spawn position and animation calculations.
- **src/app/App.ts**: Orchestrates global rendering cadence based on detected idle states to balance performance and visual responsiveness.

## Known Issues and Resolutions
- **Spawn Position Corruption**: Resolved coordinate drift in `TrafficManager.ts` by eliminating the reuse of scratch vectors across distinct calculation flows.
- **GC Overhead**: Eliminated rendering slowdowns by replacing per-frame `Vector3` object allocations in the `syncConnectorCars` animation loop with preallocated scratch buffers.

## Rules and Guidelines
- Always use `*ToRef` methods in hot animation loops (e.g., `tick()`, `sync` methods).
- Never instantiate new `Vector3` or `Vector3.Zero()` objects within per-frame update cycles.
- Use distinct scratch vectors for independent calculation flows to prevent data corruption.

For further technical drill-down, refer to [Traffic Manager Optimization](traffic_manager_optimization.md) for regression details and [Traffic Manager Performance Optimization](traffic_manager_performance_optimization.md) for specific allocation strategy implementation.