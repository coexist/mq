---
children_hash: 253da1a9bc6d13ebed515bc3ae6372e1bee01d95205bfe2e19f1f1295721fc15
compression_ratio: 0.6183510638297872
condensation_order: 1
covers: [building_factory/_index.md, system_components.md, system_components/_index.md]
covers_token_total: 752
summary_level: d1
token_count: 465
type: summary
---
# System Components Structural Summary

This summary provides an overview of the core architectural components and visual management systems, consolidating data from building factory operations and UI telemetry.

### Building Factory Architecture
Managed via `src/city/BuildingFactory.ts`, this system handles procedural generation and visual state for city buildings.
*   **Data Pipeline**: Processes raw data through `createBuilding`/`updateBuilding` to `applyDataVisuals`, utilizing PBR material caching (pattern: `^bldg_pbr_[a-z]+_[0-9]+$`).
*   **Visual Logic**: Synchronizes fire effects via `PointLight` updates (50ms intervals) and maps texture rows to prevent visual bunching.
*   **Constraints**: Building height is clamped between 4 and 90 units. Fire effects trigger when `age > 120` and `depth > 0`.
*   *Drill-down*: Refer to `building_factory_architecture.md` and `building_fire_effect.md`.

### UI Overlay and Telemetry
The UI system (`src/ui/Overlay.ts`) enforces consistent queue telemetry representation across zoom levels.
*   **Queue Color Mapping**:
    *   `<10s`: Blue
    *   `10-30s`: Yellow
    *   `30-60s`: Orange
    *   `>60s`: Red
*   **Critical Alerts**: Fire effects activate for queues exceeding 120s to highlight latency.
*   *Drill-down*: Refer to `ui_overlay_and_legend.md`.

### Core System Management
The broader architectural landscape is divided into domain-specific managers ensuring modularity and performance:
*   **Domain Managers**: `TerrainGenerator` (island), `BuildingManager` (city layout), `HighwayRenderer` (inter-cluster links), and `TrafficManager` (car instances).
*   **Rendering & LOD**: Supports LOD management (FAR/MEDIUM/CLOSE tiers) and theme-based rendering (day/night/pastel).
*   **Search**: Implements search indexing for all topology entities.
*   *Drill-down*: Refer to `system_components.md`.