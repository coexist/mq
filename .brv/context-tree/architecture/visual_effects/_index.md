---
children_hash: d66a885ff8289b7aa151e5daa494e48b8a4c34a00159b4d3b81a75ab17f47454
compression_ratio: 0.541002277904328
condensation_order: 1
covers: [building_fire_effect.md, building_visuals/_index.md, context.md]
covers_token_total: 878
summary_level: d1
token_count: 475
type: summary
---
# Visual Effects and Building Visualization Summary

This domain governs the rendering logic, telemetry-based styling, and visual effects for city buildings. It integrates performance metrics with spatial rendering to provide a real-time view of network and queue status.

## Core Building Visualization
Buildings are rendered by `src/city/BuildingFactory.ts` with heights derived from capacity (`capacity / 1000`, clamped 4-90 units). Visual states are color-coded based on building age:
- **<10s:** Blue
- **10-30s:** Yellow
- **30-60s:** Orange
- **>60s:** Red
- **>120s (with depth > 0):** Fire effect activation.

## Telemetry and LOD Management
The system synchronizes high-detail PBR meshes with lower-detail blocks to prevent visual popping, managed by `src/city/LodManager.ts`.
- **LOD Consistency:** PBR and LOD color constants are unified (e.g., Red: 1.0, 0.16, 0.1; Blue: 0.2, 0.6, 1.0).
- **District Rendering:** `src/city/BuildingManager.ts` renders districts on 30-unit slabs with a road overlay, utilizing a fixed alpha of 0.76 to ensure underlying CPU/memory telemetry remains visible.
- **Telemetry Mapping:** CPU loads use a warm spectrum (Yellow/Orange/Red), while memory usage utilizes a distinct magenta/purple/blue range.

## Experimental Effects: Building Fire Prototype
The `building_fire_effect.md` entry documents an experimental fire prototype implemented for warning buildings. It utilizes layered fire planes, inner cores, roof glow, smoke, and pulsing point lights. This effect is currently limited to a single building and tracked in isolation (commit 81ea380).

For further implementation details, refer to:
- [Building Visualization Model](building_visualization_model.md)
- [Building Visuals and Queue Profiling](building_visuals_and_queue_profiling.md)
- [LOD Building Color Mapping](lod_building_color_mapping.md)
- [Building Fire Effect](building_fire_effect.md)