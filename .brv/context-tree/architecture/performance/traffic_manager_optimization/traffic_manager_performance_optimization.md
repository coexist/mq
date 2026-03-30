---
title: Traffic Manager Performance Optimization
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-29T13:43:09.248Z'
updatedAt: '2026-03-29T13:43:09.248Z'
---
## Raw Concept
**Task:**
Optimize TrafficManager to reduce garbage collection overhead

**Changes:**
- Eliminated Vector3 object allocations in connector-car animation
- Replaced per-frame Vector3 operations with preallocated scratch vectors
- Utilized Babylon.js *ToRef methods for in-place vector updates

**Files:**
- src/city/TrafficManager.ts

**Flow:**
syncConnectorCars() -> applyConnectorOrientation() -> tick()

**Timestamp:** 2026-03-30

## Narrative
### Structure
TrafficManager handles vehicle animation in city districts and highway connectors. Optimization focused on connector-car animation loops.

### Highlights
Reduced rendering slowdowns caused by frequent GC cycles. Eliminated per-frame allocations in the animation loop by maintaining scratch buffers (tempPosition, tempXAxis, tempYAxis, tempZAxis) within each ConnectorCarData instance.

### Rules
Rule 1: Always use *ToRef methods (e.g., addToRef, subtractToRef, LerpToRef) in hot animation loops to avoid object creation.
Rule 2: Reuse Vector3 objects across frames by declaring them as class-level or instance-level scratch buffers.
Rule 3: Avoid new Vector3() or Vector3.Zero() within tick() or per-frame sync methods.

## Facts
- **performance_bottleneck**: TrafficManager connector-car animation was causing rendering slowdowns due to GC overhead from frequent Vector3 object allocations. [project]
- **optimization_strategy**: Preallocating scratch vectors and using Babylon.js *ToRef methods eliminated per-frame allocations in the TrafficManager animation loop. [project]
