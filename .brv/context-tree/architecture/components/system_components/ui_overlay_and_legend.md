---
title: UI Overlay and Legend
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-27T09:48:25.856Z'
updatedAt: '2026-03-27T09:48:25.856Z'
---
## Raw Concept
**Task:**
Document UI overlay legend and queue visualization thresholds

**Changes:**
- Updated legend to clarify queue color meaning
- Added explicit note about color consistency across zoom levels
- Added fire effect threshold for queues > 120s

**Files:**
- src/ui/Overlay.ts

**Flow:**
UI Renders legend -> Legend displays thresholds -> User interprets queue state

**Timestamp:** 2026-03-27

## Narrative
### Structure
The Overlay component (src/ui/Overlay.ts) renders the UI panel and legend. The legend maps visual attributes to queue telemetry.

### Highlights
Queue color represents message age: <10s (blue), 10-30s (yellow), 30-60s (orange), >60s (red). Fire effect appears for queues > 120s. Lit floors represent queue depth.

### Rules
Same color meaning applies in both zoomed-in and zoomed-out views.

## Facts
- **queue_color_blue**: Queue color <10s is blue [project]
- **queue_color_yellow**: Queue color 10-30s is yellow [project]
- **queue_color_orange**: Queue color 30-60s is orange [project]
- **queue_color_red**: Queue color >60s is red [project]
- **fire_effect_threshold**: Fire effect appears for queues older than 120s [project]
