---
title: Local Road and Traffic Management
tags: []
related: [architecture/overview/mq_visualiser_v3_architecture.md]
keywords: []
importance: 60
recency: 1
maturity: draft
updateCount: 2
createdAt: '2026-03-25T13:31:28.975Z'
updatedAt: '2026-03-25T21:53:17.870Z'
---
## Raw Concept
**Task:**
Implement four-lane local roads and connector traffic

**Changes:**
- Added four-lane local roads with connector traffic
- Implemented local-road endpoint geometry
- Added composite district IDs to HighwayLayoutData
- Implemented path-following lane dividers and connector-car traffic

**Files:**
- src/network/HighwayRenderer.ts
- src/network/LocalRoadGeometry.ts
- src/city/TrafficManager.ts
- src/network/ChannelMapper.ts

**Flow:**
syncPool (LOD check) -> computeLocalRoadEndpoints -> allocate cars -> tick (update positions/lerp connector cars)

**Timestamp:** 2026-03-25

**Author:** dev

**Patterns:**
- `^Bearer\s+[A-Za-z0-9-._~+/]+=*$` - Validates Bearer token format in Authorization header

## Narrative
### Structure
Traffic management uses syncPool to manage carPool (300 units) and connectorPool (120 units) based on LOD tiers (FAR, MEDIUM, CLOSE). HighwayRenderer handles rendering of roads and lane dividers.

### Dependencies
Relies on HighwayLayoutData for channel mapping and LocalRoadEndpoints for road geometry.

### Highlights
Local roads leverage createRibbon with lane dividers; highways use Curve3 quadratic bezier tubes. Lane dividers use dashed lines with specific colors (0.95, 0.85, 0.35 for central, 0.92, 0.92, 0.92 for side).

### Rules
Rule 1: SyncPool clears pools if LOD is FAR.
Rule 2: Min road length for LocalRoadEndpoints is 2 units.

### Examples
Connector cars lerp along road paths with lateral offsets.

## Facts
- **rendering_technique**: Local roads use createRibbon with 3-lane dividers. [project]
- **lane_divider_color**: Central lane divider color is (0.95, 0.85, 0.35). [project]
- **car_pool_capacity**: CarPool capacity is 300 units. [project]
- **connector_pool_capacity**: ConnectorPool capacity is 120 units. [project]
- **min_road_length**: Minimum local road length is 2 units. [project]
