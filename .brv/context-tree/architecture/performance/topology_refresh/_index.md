---
children_hash: 56726e4f675e71a93fadafee967639ba935ede8c97c3891674828a850e00a6d5
compression_ratio: 0.7020316027088036
condensation_order: 0
covers: [topology_refresh_and_polling_optimization.md]
covers_token_total: 443
summary_level: d0
token_count: 311
type: summary
---
### Structural Summary: Topology Refresh and Polling Optimization

This entry details the architectural implementation of efficient state synchronization and render-bypassing mechanisms for the MQ Visualiser system.

**Core Mechanisms**
*   **Fingerprint-Based Change Detection**: Implemented in `src/data/TopologyLoader.ts`, the system uses a hash-based fingerprint builder to compare current topology states against previous snapshots.
*   **Render Optimization**: If the fingerprint hash matches, the application triggers a no-op render path, bypassing intensive layout recalculations and highway/building updates.
*   **Polling Strategy**: Centralized in `src/app/App.ts`, the polling interval is locked to a fixed 30000ms duration to ensure consistent client-side stability.

**Key Technical Parameters**
*   **Fingerprint Consistency**: Timestamps are explicitly excluded from the topology fingerprint to ensure identical states are correctly identified for skipping.
*   **Telemetry Thresholds**: Defined within `TopologyLoader.ts`:
    *   Hotspot: 10 (1.0% of queues)
    *   Fire: 3 (0.3% of queues)
    *   Elevated: 55 (5.5% of queues)

For granular implementation details, refer to `topology_refresh_and_polling_optimization.md`.