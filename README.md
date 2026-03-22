# MQ Topology Visualiser

A browser-based 3D visualization using Babylon.js that renders a procedurally generated island containing modern cities. It acts as an interactive operations dashboard to represent MQ messaging topology.

## Metaphor Mapping

- **1 Island** = The overall MQ landscape
- **1 City** = 1 Queue Manager Cluster
- **1 District** = 1 Queue Manager
- **1 Building** = 1 Queue
- **Highways** = Channels between queue managers

Building Data Mapping:
- **Height** = Queue Capacity
- **Window Emissive intensity** = Queue Depth (clamped to capacity)
- **Window Light Color** = Oldest Message Age (Blue=Fresh, Amber=Warning, Red=Stale)

## Tech Stack
- Typescript
- Vite (vanilla-ts)
- Babylon.js & @babylonjs/gui
- Simplex-noise (for procedural terrain generation)

## Project Structure
- `src/main.ts` & `src/app/App.ts`: Entry points and core render loop.
- `src/scene` & `src/camera` & `src/terrain` & `src/ocean`: 3D environment generation.
- `src/world`, `src/city`, `src/network`: Math & algorithms to layout nodes visually on the mesh.
- `src/data`: `TopologyLoader.ts` simulates dynamic JSON snapshots updating every 2 seconds.

## Running the Application

1. Make sure you have NodeJS installed.
2. In the project directory, install dependencies:
   \`\`\`bash
   npm install
   \`\`\`
3. Start the Vite dev server:
   \`\`\`bash
   npm run dev
   \`\`\`
4. Open your browser to the local address provided by Vite (e.g., `http://localhost:5173`).

## Extending to Live Data

Currently, `src/data/TopologyLoader.ts` mocks an interval of varying queue depths to demonstrate Babylon's real-time, zero-recreation mesh updates (scaling and material manipulation).
To replace this with a real JSON feed:
1. Update `TopologyLoader.ts#getMockData()` to use `fetch("http://my-real-backend/topology")`
2. Keep the `App.ts` update interval, or switch it to WebSockets. The `BuildingManager` handles diffing the objects by ID automatically.
