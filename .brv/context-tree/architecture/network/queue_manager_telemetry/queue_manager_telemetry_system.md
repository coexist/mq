---
title: Queue Manager Telemetry System
tags: []
keywords: []
importance: 55
recency: 1
maturity: draft
updateCount: 1
createdAt: '2026-03-29T07:21:14.216Z'
updatedAt: '2026-03-29T07:42:51.613Z'
---
## Raw Concept
**Task:**
Queue Manager Telemetry Visualization

**Changes:**
- Migrated telemetry visualization from geometric overlays to district base coloring
- Updated BuildingManager.ts to handle CPU/Memory tinting
- Updated Overlay.ts with new telemetry legend
- Updated data structures in TopologyTypes.ts

**Files:**
- src/city/BuildingManager.ts
- src/ui/Overlay.ts
- src/data/TopologyTypes.ts

**Flow:**
QueueManager metrics -> BuildingManager -> slab/border material updates

**Timestamp:** 2026-03-29

## Narrative
### Structure
Uses district slab color for CPU usage and border trim color for memory usage.

### Dependencies
Dependent on QueueManager interface in TopologyTypes.ts.

### Highlights
Color-coded visual feedback for CPU and memory usage, replacing geometric overlays.

### Rules
CPU Color Mapping: >=0.9: (1.0, 0.2, 0.14), >=0.65: (1.0, 0.58, 0.18), >=0.35: (0.95, 0.86, 0.52), <0.35: (0.72, 0.76, 0.82)
Memory Color Mapping: >=0.9: (0.98, 0.28, 0.62), >=0.65: (0.7, 0.34, 1.0), >=0.35: (0.24, 0.64, 1.0), <0.35: (0.22, 0.9, 0.95)

## Facts
- **telemetry_visualization**: Queue Manager telemetry uses district base colors instead of geometric overlays [project]
- **building_manager**: BuildingManager.ts handles slab and border material tinting based on QM telemetry [project]
