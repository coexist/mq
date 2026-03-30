---
children_hash: 2dce83cbb17d15ba429ada00ff5d2efb21472b20c9e85d5f1d1f98247bd5e745
compression_ratio: 0.5044510385756676
condensation_order: 0
covers: [ui_overlay_and_legend.md]
covers_token_total: 337
summary_level: d0
token_count: 170
type: summary
---
# UI Overlay and Legend Summary

The UI Overlay and Legend system (src/ui/Overlay.ts) provides visual feedback for queue telemetry, ensuring consistent data representation across all zoom levels.

## Key Architectural Highlights
- **Queue Color Mapping**: Visual cues are strictly enforced based on message age:
  - <10s: Blue
  - 10-30s: Yellow
  - 30-60s: Orange
  - >60s: Red
- **Visual Effects**: A fire effect is triggered for queues older than 120s to highlight critical latency.
- **Consistency**: Legend thresholds remain uniform regardless of user zoom level to maintain interpretability.

For detailed implementation logic, refer to the source file: `src/ui/Overlay.ts`.