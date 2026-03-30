---
title: Camera Ground Clearance
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-26T10:15:44.805Z'
updatedAt: '2026-03-26T10:15:44.805Z'
---
## Raw Concept
**Task:**
Implement ground-clearance clamp for ArcRotate camera

**Changes:**
- Added per-frame ground-clearance clamp to MapCameraController.ts

**Files:**
- src/camera/MapCameraController.ts

**Flow:**
detect low camera position -> calculate minTargetY -> adjust target.y

**Timestamp:** 2026-03-26

## Narrative
### Structure
The ArcRotate camera in MapCameraController.ts now includes a per-frame clamp to prevent the camera target from dipping below ground level, building upon existing beta limits.

### Highlights
Enforces minimum camera height using a geometric clamp calculation.

### Rules
Clamp formula: minTargetY = minCameraHeight - cos(beta)*radius

## Facts
- **camera_clamp**: Ground-clearance clamp added to ArcRotate camera in MapCameraController.ts [project]
- **camera_clamp**: Minimum camera height enforced by raising target.y [project]
- **camera_clamp**: Clamp formula: minTargetY = minCameraHeight - cos(beta)*radius [project]
