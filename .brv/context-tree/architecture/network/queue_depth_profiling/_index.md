---
children_hash: 61243cc9159316aca963afecbc51856f9f6d49c915eadff56ad4daa4d26a02bc
compression_ratio: 0.7718631178707225
condensation_order: 0
covers: [queue_depth_profiling.md]
covers_token_total: 263
summary_level: d0
token_count: 203
type: summary
---
### Queue Depth Profiling
The system optimizes queue visualization by focusing on critical-hotspot identification within `src/data/TopologyLoader.ts`. The workflow involves queue fill analysis followed by threshold-based fire effect triggering.

Key architectural highlights:
* **Trigger Logic**: The fire effect is restricted to a small slice (0.3%) of total queues to maintain visual clarity.
* **Threshold Definition**: Critical hotspots are defined as queues exhibiting 92-99% fill.
* **Optimization**: Profiling thresholds were specifically tuned to ensure this minor slice consistently exceeds the fire trigger threshold, while remaining queues are flagged as materially loaded but below the fire-trigger threshold.

For granular implementation details, refer to the full entry: `queue_depth_profiling.md`.