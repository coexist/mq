---
title: Queue Depth Profiling
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-26T10:02:25.684Z'
updatedAt: '2026-03-26T10:02:25.684Z'
---
## Raw Concept
**Task:**
Update mock queue depth generation

**Changes:**
- Improved queue depth distribution to reflect real-world MQ behavior

**Files:**
- src/data/TopologyLoader.ts

**Flow:**
Queue identity hash -> modulus -> time-based wave -> depth assignment

**Timestamp:** 2026-03-26

## Narrative
### Structure
Queue depths are generated using deterministic profiling based on queue identity and a time-based wave.

### Highlights
Most queues have depth 0-1. 4.5% elevated band. 0.8% hotspot population with meaningful backlog. Backlog severity correlates with message age.

### Rules
Validation: npx tsc --noEmit must pass.

## Facts
- **queue_depth_distribution**: Queue hotspots account for 0.8% of total population [project]
- **queue_depth_distribution**: Elevated queue bands account for 4.5% of total population [project]
