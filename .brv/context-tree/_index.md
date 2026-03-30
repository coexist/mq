---
children_hash: 05e06f1637943bd7b70e197549002a9ad858a80f637114ba378231759a6448bd
compression_ratio: 0.7745901639344263
condensation_order: 3
covers: [architecture/_index.md]
covers_token_total: 732
summary_level: d3
token_count: 567
type: summary
---
# Structural Summary: mq_visualiser_v3 Architecture (Level d3)

The mq_visualiser_v3 architecture is a modular, high-performance 3D visualization engine built on Vite, TypeScript, and Babylon.js. It maps message queue (MQ) topologies onto procedural cityscapes, prioritizing deterministic simulation and low-overhead rendering.

### Core Architecture & Infrastructure
- Engine Lifecycle: Managed by `src/app/App.ts` and `src/scene/createScene.ts`.
- Navigation: `MapCameraController.ts` supports viewport-centered orbital movement with raycasting-based ground-clamping (min height 4 units).
- UI/Telemetry: `src/ui/Overlay.ts` provides a 4-tier color-coded queue depth legend (Blue <10s to Red >60s).

### Simulation Systems
- Building Factory (`src/city/BuildingFactory.ts`): Handles procedural generation and PBR material caching. Buildings include fire effects for queues exceeding 120s.
- Traffic Management (`src/city/TrafficManager.ts`): Coordinates vehicle pools using orthonormal basis-derived Quaternions for stable orientation.
- Network Rendering (`src/network/HighwayRenderer.ts`): Visualizes inter-cluster links based on topology data loaded via `src/data/TopologyLoader.ts`.

### Performance & Memory Optimization
- Idle Throttling: Reduces rendering quality and slows telemetry polling (2s to 8s) after 2500ms of inactivity.
- Frame Optimization: Throttles non-critical updates (traffic, labels) based on camera motion (>8 units).
- Memory Management: Eliminates garbage collection by avoiding object instantiation in hot loops; uses class-level scratch buffers and `*ToRef` methods.
- Topology Sync: Uses hash-based fingerprinting to prevent redundant layout recalculations.

### Current Status & Roadmap
Development is currently transitioning from static mock data to live WebSocket integration. Key improvements include resolving `ChannelMapper` collision logic and addressing lifecycle cleanup debt.

For implementation details, see:
- Camera: `camera_orbit_behavior.md`, `camera_ground_clearance.md`
- Network: `queue_depth_profiling.md`, `queue_manager_telemetry_system.md`
- Performance: `traffic_manager_optimization.md`, `idle_throttling_and_visual_optimizations.md`
- Components: `building_factory_architecture.md`, `ui_overlay_and_legend.md`