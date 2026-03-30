---
title: LOD Building Color Mapping
tags: []
keywords: []
importance: 55
recency: 1
maturity: draft
updateCount: 1
createdAt: '2026-03-26T10:11:54.511Z'
updatedAt: '2026-03-27T09:45:41.251Z'
---
## Raw Concept
**Task:**
Align LOD block colors with close-up PBR palette

**Changes:**
- Updated LOD block colors and emissive values in LodManager.ts to match BuildingFactory.ts age colors.

**Files:**
- src/city/LodManager.ts

**Timestamp:** 2026-03-27

## Narrative
### Structure
LodManager uses StandardMaterial for FAR/MEDIUM tier buildings. Colors are mapped based on building age.

### Highlights
LOD colors were previously darker approximations. Now exactly match PBR palette.

### Rules
Age thresholds: >60 (red), >=30 (orange), >=10 (yellow), <10 (blue).

### Examples
Blue definition: new Color3(0.2, 0.6, 1.0)

## Facts
- **lod_color_blue**: LOD blue color: (0.2, 0.6, 1.0) [project]
- **lod_color_yellow**: LOD yellow color: (1.0, 0.88, 0.24) [project]
- **lod_color_orange**: LOD orange color: (1.0, 0.5, 0.08) [project]
- **lod_color_red**: LOD red color: (1.0, 0.16, 0.1) [project]
