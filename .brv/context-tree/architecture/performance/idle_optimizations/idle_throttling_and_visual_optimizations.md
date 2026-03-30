---
title: Idle Throttling and Visual Optimizations
tags: []
keywords: []
importance: 55
recency: 1
maturity: draft
updateCount: 1
createdAt: '2026-03-27T09:18:30.036Z'
updatedAt: '2026-03-29T10:30:37.049Z'
---
## Raw Concept
**Task:**
Implement performance optimizations for idle state

**Changes:**
- Reduced rendering pipeline samples and bloom weight
- Introduced adaptive telemetry polling (2s active / 8s idle)
- Added render loop throttling for idle state
- Optimized building district road-surface alpha overdraw

**Files:**
- src/scene/createScene.ts
- src/app/App.ts
- src/city/BuildingManager.ts

**Timestamp:** 2026-03-29

## Narrative
### Structure
Optimizations categorized into Rendering Pipeline, Telemetry, and Visual Overdraw.

### Dependencies
Requires performance.now() and engine.getDeltaTime() support.

### Highlights
Significant reduction in GPU load during idle by reducing render loop frequency and visual complexity.

### Rules
Idle state threshold: 2500ms since last interaction.

## Facts
- **rendering_pipeline**: Rendering pipeline samples reduced from 4 to 1 [project]
- **rendering_pipeline**: Bloom weight reduced from 0.8 to 0.45 [project]
- **telemetry**: Telemetry polling: 2s active, 8s idle [project]
- **idle_threshold**: Idle threshold: 2500ms [project]
- **visual_overdraw**: District road-surface alpha: 0.88 [project]
