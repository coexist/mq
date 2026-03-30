---
children_hash: b5c5bc8ff27f7be64f22235db099580ee42d9a35609dd0c7531097880b904412
compression_ratio: 0.4936708860759494
condensation_order: 0
covers: [building_visualization_model.md, building_visuals_and_queue_profiling.md, lod_building_color_mapping.md]
covers_token_total: 1027
summary_level: d0
token_count: 507
type: summary
---
# Building Visualization and Telemetry Overview

This domain covers the visual rendering, Level of Detail (LOD) management, and telemetry styling for city buildings and districts.

## Core Visualization Logic (Building Visualization Model)
The system visualizes buildings based on capacity and age data provided by `src/data/TopologyLoader.ts`. 
- **Height Calculation:** Clamped between 4 and 90 units; defined as `capacity / 1000`.
- **Age-Based Coloring:** Buildings are color-coded by age: <10s (blue), 10-30s (yellow), 30-60s (orange), and >60s (red). 
- **Effects:** Fire effects activate for buildings with `age > 120s` and `depth > 0`.
- **Key Components:** `src/city/BuildingFactory.ts` manages building properties, while `src/city/LodManager.ts` handles distance-based culling (LOD FAR threshold: 800).

## District and Telemetry Rendering (Building Visuals and Queue Profiling)
`src/city/BuildingManager.ts` governs district layouts, utilizing a 30-unit deep concrete slab with a road grid overlay.
- **Visual Layering:** District material alpha is strictly set to **0.76** to allow CPU/memory telemetry colors on the underlying slab to remain visible through the road grid.
- **Telemetry Mapping:** Colors scale based on usage percentages:
    - **CPU:** Highlights include thresholds at >=0.9 (red-tinted), >=0.65 (orange-tinted), and >=0.35 (yellow-tinted).
    - **Memory:** Utilizes a distinct spectral range (magenta/purple/blue) to differentiate from CPU load.

## LOD Synchronization (LOD Building Color Mapping)
`src/city/LodManager.ts` maintains consistency between high-detail PBR buildings and lower-detail LOD blocks.
- **Color Alignment:** LOD colors now exactly match the PBR palette defined in `BuildingFactory.ts` to prevent visual popping.
- **Color Constants:** Blue (0.2, 0.6, 1.0), Yellow (1.0, 0.88, 0.24), Orange (1.0, 0.5, 0.08), and Red (1.0, 0.16, 0.1).

For implementation details, refer to the source files in `src/city/` and the specific module documentation provided in the child entries.