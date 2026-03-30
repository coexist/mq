---
title: Traffic Manager Orientation
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-26T09:57:34.437Z'
updatedAt: '2026-03-26T09:57:34.437Z'
---
## Raw Concept
**Task:**
Refine connector-car orientation in TrafficManager

**Changes:**
- Replaced Euler-based rotation with Orthonormal basis + Quaternion rotation

**Files:**
- src/city/TrafficManager.ts

**Flow:**
derive basis from tangent -> apply Quaternion.RotationQuaternionFromAxisToRef

**Timestamp:** 2026-03-26

## Narrative
### Structure
Connector-car orientation logic updated to use orthonormal basis derived from road tangent.

### Highlights
Eliminated heading mismatches on local highways; improved stability on slopes using Quaternion-based rotation.

### Rules
Use Quaternion.RotationQuaternionFromAxisToRef for consistent orientation across road headings and slopes.

## Facts
- **car_orientation**: Connector cars derive local +X from travel direction [project]
- **orientation_method**: Orthonormal basis used for orientation to avoid Euler rotation issues [project]
