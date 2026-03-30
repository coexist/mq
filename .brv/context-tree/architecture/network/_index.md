---
children_hash: 6832cfa1e80ca265e3c35300a37dcc64b38289be43e2214c5935ad7f2a590553
compression_ratio: 0.28958210712183635
condensation_order: 1
covers: [local_road_and_traffic_management.md, queue_depth_profiling.md, queue_depth_profiling/_index.md, queue_manager_telemetry/_index.md, traffic_manager_orientation.md]
covers_token_total: 1699
summary_level: d1
token_count: 492
type: summary
---
### Network and Traffic Management Summary

The network architecture manages traffic and queue visualization through a tiered LOD system and deterministic profiling.

#### Local Road and Traffic Management
Traffic operations are coordinated via `src/city/TrafficManager.ts` and `src/network/HighwayRenderer.ts`. 
* **Traffic Flow**: Systems manage individual car pools (300 units) and connector pools (120 units). Roads are rendered as ribbons with 3-lane dividers (central color: 0.95, 0.85, 0.35). 
* **Orientation Refinement**: Connector-car orientation has been migrated from Euler angles to orthonormal basis-derived Quaternions (`Quaternion.RotationQuaternionFromAxisToRef`), resolving stability issues on slopes and road headings.
* **Constraints**: Minimum local road length is set to 2 units. Pools are cleared at FAR LOD tiers.

#### Queue Profiling and Telemetry
Queue behavior and system telemetry are visualized through data-driven models.
* **Queue Depth Profiling (`queue_depth_profiling.md`)**: Depths are generated deterministically in `src/data/TopologyLoader.ts` using identity hashes and time-based waves. The distribution is segmented into a primary population (0-1 depth), an elevated band (4.5%), and a critical hotspot population (0.8%).
* **Telemetry System (`queue_manager_telemetry_system.md`)**: The system maps CPU and memory usage to district visual attributes:
    * **CPU (Slab Base)**: Uses a 4-tier color ramp ranging from (0.72, 0.76, 0.82) for <0.35 usage to (1.0, 0.2, 0.14) for ≥0.90 usage.
    * **Memory (Border Trim)**: Uses a 4-tier ramp ranging from (0.22, 0.9, 0.95) for <0.35 to (0.98, 0.28, 0.62) for ≥0.90.
* **Fire Triggers**: Visual fire effects are restricted to the top 0.3% of queues (92-99% fill) to maintain clarity.

For specific implementation details, see the entries: `local_road_and_traffic_management.md`, `queue_depth_profiling.md`, `queue_manager_telemetry_system.md`, and `traffic_manager_orientation.md`.