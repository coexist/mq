import { Vector3 } from "@babylonjs/core";
import { QueueManager } from "../data/TopologyTypes";
import { getElevationAt } from "../terrain/TerrainGenerator";
import { DistrictLayoutData, BuildingLayoutData } from "../data/LayoutTypes";

export function layoutDistrict(qm: QueueManager, absoluteDistrictPos: Vector3, worldSize: number = 500): DistrictLayoutData {
    const buildings: BuildingLayoutData[] = [];
    const queues = qm.queues;
    
    // We place queues (buildings) in a grid within the district
    const columns = Math.ceil(Math.sqrt(queues.length));
    const spacing = 6; // Narrow lanes (Distance between buildings)

    const totalRows = Math.ceil(queues.length / columns) || 1;
    const offsetRangeX = ((columns - 1) * spacing) / 2;
    const offsetRangeZ = ((totalRows - 1) * spacing) / 2;

    const districtWidth = (columns * spacing) + 4;
    const districtDepth = (totalRows * spacing) + 4;

    const halfW = districtWidth / 2;
    const halfD = districtDepth / 2;

    // Scan the entire footprint tightly to find the absolute highest terrain spike
    let maxElevation = -9999;
    const step = 5;
    for (let dx = -halfW; dx <= halfW; dx += step) {
        for (let dz = -halfD; dz <= halfD; dz += step) {
            const e = getElevationAt(absoluteDistrictPos.x + dx, absoluteDistrictPos.z + dz, worldSize);
            if (e > maxElevation) maxElevation = e;
        }
    }

    // Give it a solid bump to definitively hover the block safely on top of the terrain spike
    const maxTerrainBump = 6.0; 
    const districtCenter = new Vector3(absoluteDistrictPos.x, maxElevation + maxTerrainBump, absoluteDistrictPos.z);

    // The district foundation block logic (to be rendered later) will be placed at this elevation
    // We lift the buildings slightly so they rest on top of the foundation block (e.g. height 1)
    const foundationHeight = 1.0;
    const buildingBaseY = districtCenter.y + (foundationHeight / 2);

    queues.forEach((queue, index) => {
        const row = Math.floor(index / columns);
        const col = index % columns;

        const localX = (col * spacing) - offsetRangeX;
        const localZ = (row * spacing) - offsetRangeZ;

        const buildingPos = districtCenter.add(new Vector3(localX, buildingBaseY - districtCenter.y, localZ));

        buildings.push({
            queueName: queue.name,
            position: buildingPos,
            capacity: queue.capacity,
            depth: queue.depth,
            age: queue.oldestMessageAgeSeconds,
            parentQm: qm.name
        });
    });

    return {
        qmName: qm.name,
        center: districtCenter,
        cpuUsagePercent: qm.cpuUsagePercent,
        memoryUsagePercent: qm.memoryUsagePercent,
        dimensions: { width: districtWidth, height: foundationHeight, depth: districtDepth },
        buildings
    };
}
