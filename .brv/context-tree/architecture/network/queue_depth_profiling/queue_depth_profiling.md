---
title: Queue Depth Profiling
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-26T13:12:38.041Z'
updatedAt: '2026-03-26T13:12:38.041Z'
---
## Raw Concept
**Task:**
Adjust mock queue profiling thresholds

**Changes:**
- Reduced critical-hotspot slice size for fire effect trigger

**Files:**
- src/data/TopologyLoader.ts

**Flow:**
Queue fill analysis -> threshold evaluation -> fire effect trigger

**Timestamp:** 2026-03-27

## Narrative
### Structure
The TopologyLoader mock profiling was adjusted to ensure a small critical-hotspot slice (0.3% of queues) consistently exceeds the >90% fill threshold.

### Highlights
Critical hotspots are now defined as queues with 92-99% fill. Remaining hotspot bands are materially loaded but below the fire trigger threshold.

### Rules
Fire triggers only on 0.3% of queues with 92-99% fill.

## Facts
- **fire_effect_trigger**: Fire effect trigger is restricted to 0.3% of queues [project]
- **hotspot_threshold**: Critical hotspots are queues with 92-99% fill [project]
