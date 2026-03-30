---
children_hash: 4f11f96a86740faab22c52d8cda3c7ee2694c371f2e6dd5dc412ba0cb791eb9e
compression_ratio: 0.9077669902912622
condensation_order: 1
covers: [mq_visualiser_v3_architecture.md]
covers_token_total: 206
summary_level: d1
token_count: 187
type: summary
---
# mq_visualiser_v3 Architecture Overview

A Vite/TypeScript/Babylon.js single-page application mapping MQ topology to a 3D environment.

### Core Architecture
- **Orchestration:** `src/main.ts` (entry), `src/app/App.ts` (engine/scene control), `src/scene/createScene.ts` (initialization).
- **Flow:** Managers compute layout and rendering state; render loop updates.
- **Entities:** Maps topology to hierarchical 3D objects: City, District, Building, Highway.

### Key Systems
- **Rendering:** Babylon.js core.
- **Performance:** LOD manager for entity scaling.
- **Environment:** Procedural terrain generation and vegetation.
- **Simulation:** Traffic management system.

Refer to `mq_visualiser_v3_architecture.md` for full implementation details.