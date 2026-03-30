---
title: Building Factory Architecture
tags: []
related: [architecture/visual_effects/building_fire_effect.md]
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-27T10:07:15.260Z'
updatedAt: '2026-03-27T10:07:15.260Z'
---
## Raw Concept
**Task:**
Document BuildingFactory API and visualization logic

**Changes:**
- Fixed building facade lighting mapping (ground-up)
- Implemented ground-up texture row logic

**Files:**
- src/city/BuildingFactory.ts

**Flow:**
data -> createBuilding/updateBuilding -> applyDataVisuals -> createBuildingMaterial -> tickWarningFires

**Timestamp:** 2026-03-27

**Patterns:**
- `^bldg_pbr_[a-z]+_[0-9]+$` - Building material cache key format

## Narrative
### Structure
BuildingFactory manages building meshes, fire effects, and procedural PBR materials. Materials are cached using a key based on status and active row count.

### Dependencies
Uses PBRMaterial for facade rendering and PointLight for fire effects.

### Highlights
Active rows are mapped from the ground up to prevent bunching. Fire effects trigger based on age and depth, updated every 50ms.

### Rules
Rule 1: Building height is clamped between 4 and 90.
Rule 2: Fire effects trigger for buildings with age > 120 and depth > 0.
Rule 3: Materials are cached keyed by status and active rows.

## Facts
- **building_height_clamp**: Building height is clamped between 4 and 90 [project]
- **fire_effect_trigger**: Fire effects trigger for age > 120 and depth > 0 [project]
- **fire_tick_interval**: Fire animation update interval is 50ms [project]
