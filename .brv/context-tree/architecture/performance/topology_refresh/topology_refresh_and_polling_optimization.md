---
title: Topology Refresh and Polling Optimization
tags: []
keywords: []
importance: 50
recency: 1
maturity: draft
createdAt: '2026-03-29T13:38:56.267Z'
updatedAt: '2026-03-29T13:38:56.267Z'
---
## Raw Concept
**Task:**
Optimize topology refresh and polling mechanisms

**Changes:**
- Implemented topology change-detection layer using fingerprinting
- Set fixed 30000ms polling interval in App.ts
- Added Topology Fingerprint Builder for hash-based state comparison
- Implemented no-op render path for skipped updates
- Standardized telemetry generation in TopologyLoader.ts

**Files:**
- src/app/App.ts
- src/data/TopologyLoader.ts

**Flow:**
fetch topology -> build fingerprint -> compare with last signature -> (if changed) -> update layout/render -> (if same) -> skip render -> update overlay timestamp

**Timestamp:** 2026-03-30

## Narrative
### Structure
Topology state is hashed using a fingerprint builder. If the hash matches, intensive render operations (layout, re-render, search-index, highway/building updates) are bypassed.

### Dependencies
Telemetry values use a wave-based pattern in TopologyLoader.ts with defined thresholds for hotspots (10), fire (3), and elevated states (55).

### Highlights
Significant reduction in render overhead by skipping redundant updates. Fixed 30s polling stabilizes client-side performance.

### Rules
Topology fingerprint excludes timestamps to ensure render-skipping works correctly on identical state refreshes.

## Facts
- **polling_interval**: Polling interval is fixed at 30000ms [project]
- **hotspot_threshold**: Hotspot threshold is 10 (1.0% of queues) [project]
- **fire_threshold**: Fire threshold is 3 (0.3% of queues) [project]
- **elevated_threshold**: Elevated threshold is 55 (5.5% of queues) [project]
