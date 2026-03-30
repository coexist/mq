---
title: Building Visuals and Queue Profiling
tags: []
related: [architecture/network/queue_manager_telemetry/queue_manager_telemetry_system.md]
keywords: []
importance: 55
recency: 1
maturity: draft
updateCount: 1
createdAt: '2026-03-26T10:07:22.626Z'
updatedAt: '2026-03-29T10:02:55.624Z'
---
## Raw Concept
**Task:**
Refine district visual layering and telemetry visualization

**Changes:**
- Adjusted district material alpha to 0.76 for better CPU slab visibility
- Updated telemetry color mapping for CPU and memory usage

**Files:**
- src/city/BuildingManager.ts

**Flow:**
Layout Update -> Refresh District Visuals -> Apply Telemetry Colors

**Timestamp:** 2026-03-29

## Narrative
### Structure
BuildingManager handles city districts and telemetry visuals. District slab uses a deep concrete pillar (30 units high) with a road grid texture overlaid.

### Highlights
District transparency allows CPU usage color (slab) to be seen through the road layer (grid). Telemetry colors are mapped based on usage percentages.

### Rules
Rule: District material alpha must be 0.76 to ensure telemetry color visibility.

## Facts
- **district_transparency**: District road surface transparency is set to 0.76 alpha [project]
- **visual_layering**: CPU slab color is visible through road grid [project]
- **cpu_color_mapping**: CPU telemetry color scale: >=0.9 (1.0, 0.2, 0.14), >=0.65 (1.0, 0.58, 0.18), >=0.35 (0.95, 0.86, 0.52), default (0.72, 0.76, 0.82) [project]
- **memory_color_mapping**: Memory telemetry color scale: >=0.9 (0.98, 0.28, 0.62), >=0.65 (0.7, 0.34, 1.0), >=0.35 (0.24, 0.64, 1.0), default (0.22, 0.9, 0.95) [project]
