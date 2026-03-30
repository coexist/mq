---
title: Traffic Manager Optimization
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-29T13:52:31.343Z'
updatedAt: '2026-03-29T13:52:31.343Z'
---
## Raw Concept
**Task:**
Fix traffic manager spawn position regression and idle rendering performance

**Changes:**
- Fixed connector-car spawn position corruption in TrafficManager.ts
- Implemented distinct reusable temp vectors in TrafficManager.ts
- Relaxed idle render-cadence cap in App.ts
- Adjusted idle traffic throttling to every 3rd frame

**Files:**
- src/city/TrafficManager.ts
- src/app/App.ts

**Flow:**
Traffic update frequency check -> idle detection -> vector calculation -> rendering

**Timestamp:** 2026-03-30

**Author:** System

## Narrative
### Structure
TrafficManager.ts uses distinct temp vectors for spawn position calculations. App.ts manages rendering cadence based on idle state.

### Dependencies
Relies on Vector3 math for coordinate calculations. Idle detection triggers after 2.5s of inactivity.

### Highlights
Resolved coordinate drift by eliminating scratch vector reuse. Improved perceived responsiveness during idle by relaxing render throttling.

### Rules
Rule 1: Use distinct reusable vectors for coordinate calculations to avoid drift.

### Examples
Idle traffic throttling: !idle || (renderFrameCount % 3 === 0)

## Facts
- **traffic_manager_bug**: TrafficManager regression caused by scratch vector reuse [project]
- **idle_threshold**: Idle detection threshold is 2500ms [project]
- **idle_throttling**: Idle traffic throttling frequency is every 3rd frame [project]
