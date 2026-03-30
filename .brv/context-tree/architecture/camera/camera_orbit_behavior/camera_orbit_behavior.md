---
title: Camera Orbit Behavior
tags: []
related: [architecture/camera/camera_ground_clearance.md]
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-29T10:21:10.756Z'
updatedAt: '2026-03-29T10:21:10.756Z'
---
## Raw Concept
**Task:**
Implement viewport-centered camera orbit and target lerping

**Changes:**
- Anchored rotation toward the world point under the viewport center
- Implemented continuous target lerping during active orbiting
- Added viewport-center picking against visible geometry
- Added fallback to ground plane (y=0) intersection
- Refined wheel precision for zoom speed

**Files:**
- src/camera/MapCameraController.ts

**Flow:**
detect orbiting -> pick viewport center -> (hit geometry or ground plane) -> lerp target to point

**Timestamp:** 2026-03-29

**Author:** meowso

## Narrative
### Structure
The MapCameraController uses ArcRotateCamera configured for dashboard visualization. Orbit behavior is updated in the onBeforeRenderObservable.

### Dependencies
Uses @babylonjs/core scene picking and raycasting.

### Highlights
Smooth, focus-aware camera movement that prevents disorientation during navigation.

### Rules
Rule 1: Orbiting is detected by checking inertialAlphaOffset and inertialBetaOffset thresholds.
Rule 2: Camera eye height is clamped to minCameraHeight (4) relative to the ground plane.

### Examples
During orbit, if scene.pick hits a building, the camera target lerps to the building surface point.
