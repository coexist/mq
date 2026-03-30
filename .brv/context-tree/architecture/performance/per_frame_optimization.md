---
title: Per-Frame Optimization
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-26T09:53:18.051Z'
updatedAt: '2026-03-26T09:53:18.051Z'
---
## Raw Concept
**Task:**
Performance pass to optimize per-frame operations

**Changes:**
- Optimized TrafficManager.syncPool to only run on meaningful camera state changes
- Updated LodManager.update to return cameraStateChanged flag
- Throttled LabelManager label visibility recalculation to every 6 frames or significant camera movement

**Files:**
- src/app/App.ts
- src/city/LodManager.ts
- src/city/TrafficManager.ts
- src/ui/LabelManager.ts

**Flow:**
render loop -> check cameraStateChanged -> sync traffic pools

**Timestamp:** 2026-03-26

## Narrative
### Structure
Performance optimization focused on reducing CPU overhead during stationary camera periods.

### Highlights
Traffic pool maintenance and GUI label visibility checks are now throttled, significantly reducing per-frame CPU usage.

### Rules
Label visibility refreshes every 6 frames or when camera moves > 8 world units.

## Facts
- **traffic_management**: Traffic pool maintenance is now triggered only on meaningful camera state changes. [project]
- **ui_performance**: Label visibility recalculation is throttled to every 6 frames or > 8 world units of camera movement. [project]
