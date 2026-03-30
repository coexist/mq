---
children_hash: 0cb3693707dfb016ff0e425ed4935d8ba30d3c84fba005bd4d39e8005a531eef
compression_ratio: 0.1903765690376569
condensation_order: 2
covers: [camera/_index.md, components/_index.md, future_work/_index.md, network/_index.md, overview/_index.md, performance/_index.md, visual_effects/_index.md]
covers_token_total: 3346
summary_level: d2
token_count: 637
type: summary
---
# Structural Summary: mq_visualiser_v3 Architecture

The mq_visualiser_v3 project is a Vite/TypeScript/Babylon.js 3D application that maps MQ topology to a procedurally generated city. The architecture is modularized into domain-specific managers designed for high-performance rendering and simulation.

### Core Systems and Infrastructure
- Orchestration: Centered in `src/app/App.ts` and `src/scene/createScene.ts`, managing the engine lifecycle.
- Camera: `MapCameraController.ts` implements viewport-centered orbital navigation with raycasting and ground-clamping (min height 4 units) to ensure safe navigation.
- UI/Telemetry: `src/ui/Overlay.ts` provides consistent visual feedback using a 4-tier color ramp for queue depths (Blue <10s to Red >60s).

### City and Network Simulation
- Building Factory: `src/city/BuildingFactory.ts` manages procedural generation, PBR material caching, and height constraints (4-90 units). Buildings utilize fire effects for queues >120s.
- Traffic Management: `src/city/TrafficManager.ts` coordinates vehicle pools. Orientation uses orthonormal basis-derived Quaternions (`Quaternion.RotationQuaternionFromAxisToRef`) to resolve stability issues.
- Network: `src/network/HighwayRenderer.ts` handles inter-cluster links. Queue behavior is deterministic, generated via `src/data/TopologyLoader.ts` using identity hashes.

### Performance and Optimization
- Idle Throttling: Automatically reduces rendering quality and telemetry polling intervals (2s to 8s) after 2500ms of inactivity.
- Per-Frame Optimization: Throttles non-critical updates (traffic, labels) based on camera movement thresholds (>8 units).
- Memory Management: Prohibits object instantiation in hot loops; utilizes class-level scratch buffers and `*ToRef` methods to eliminate garbage collection overhead.
- Topology Sync: Uses fingerprint-based hashing (`TopologyLoader.ts`) to bypass expensive layout recalculations when state remains unchanged.

### Future Work and Limitations
Development focuses on resolving `ChannelMapper` collision logic and transitioning to live WebSocket integration. Current technical debt includes missing lifecycle cleanup and reliance on static mock data.

For detailed implementation, refer to:
- Camera: `camera_orbit_behavior.md`, `camera_ground_clearance.md`
- Network: `queue_depth_profiling.md`, `queue_manager_telemetry_system.md`
- Performance: `traffic_manager_optimization.md`, `idle_throttling_and_visual_optimizations.md`
- Components: `building_factory_architecture.md`, `ui_overlay_and_legend.md`