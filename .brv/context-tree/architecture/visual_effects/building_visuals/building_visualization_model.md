---
title: Building Visualization Model
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-27T05:48:22.242Z'
updatedAt: '2026-03-27T05:48:22.242Z'
---
## Raw Concept
**Task:**
Document building visualization logic

**Files:**
- src/city/BuildingFactory.ts
- src/city/LodManager.ts
- src/data/TopologyLoader.ts

**Flow:**
data load -> apply visuals (color/height) -> manage LOD -> trigger effects

**Timestamp:** 2026-03-27

**Patterns:**
- `age > 120 && depth > 0` - Fire effect activation condition
- `Color3(1, 0.16, 0.1)` - Red color mapping for >60s age

## Narrative
### Structure
Visuals are controlled by BuildingFactory (colors/heights), LodManager (distance-based culling), and TopologyLoader (capacity/depth data).

### Dependencies
Requires capacity (BuildingFactory) and age/depth data from TopologyLoader.

### Highlights
Age-based coloring (<10s blue, 10-30s yellow, 30-60s orange, >60s red). Fire effects trigger at age > 120s.

### Rules
Rule 1: Height clamped between 4 and 90.
Rule 2: Fire effect requires depth > 0.
Rule 3: LOD FAR threshold is 800.

### Examples
Building height = capacity / 1000.

## Facts
- **building_height**: Building height is capacity / 1000, clamped 4-90 [project]
- **fire_effect**: Fire effect triggers at age > 120s and depth > 0 [project]
- **lod_threshold**: LOD FAR threshold is 800 [project]
