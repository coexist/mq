---
children_hash: 12d52cc6ff8f8c26000f91def402a937fcec33eedb6df74ae6dcfa971a810c9c
compression_ratio: 0.8169761273209549
condensation_order: 0
covers: [queue_manager_telemetry_system.md]
covers_token_total: 377
summary_level: d0
token_count: 308
type: summary
---
# Queue Manager Telemetry System Overview

The Queue Manager Telemetry System has transitioned from geometric overlays to a district-based color mapping approach, providing more intuitive visual feedback for CPU and memory usage.

## Architectural Changes
- **Visual Mapping**: CPU usage is now represented by district slab base colors, while memory usage is indicated by district border trim colors.
- **Data Integration**: The system utilizes the `QueueManager` interface defined in `src/data/TopologyTypes.ts` to drive updates.
- **Component Updates**: 
    - `src/city/BuildingManager.ts`: Manages the application of material tints based on telemetry data.
    - `src/ui/Overlay.ts`: Updates the telemetry legend to reflect the new color-coded system.

## Color Mapping Rules
The system enforces specific chromatic thresholds for system metrics:

### CPU Usage (Slab Base)
- ≥ 0.90: (1.0, 0.2, 0.14)
- ≥ 0.65: (1.0, 0.58, 0.18)
- ≥ 0.35: (0.95, 0.86, 0.52)
- < 0.35: (0.72, 0.76, 0.82)

### Memory Usage (Border Trim)
- ≥ 0.90: (0.98, 0.28, 0.62)
- ≥ 0.65: (0.7, 0.34, 1.0)
- ≥ 0.35: (0.24, 0.64, 1.0)
- < 0.35: (0.22, 0.9, 0.95)

For further implementation details, refer to the full `queue_manager_telemetry_system.md` entry.