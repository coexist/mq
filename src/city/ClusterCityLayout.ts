import { Vector3 } from "@babylonjs/core";
import { Cluster } from "../data/TopologyTypes";
import { layoutDistrict } from "./DistrictLayout";
import { DistrictLayoutData } from "../data/LayoutTypes";

export function layoutClusterCity(cluster: Cluster, cityCenter: Vector3, worldSize: number = 500): DistrictLayoutData[] {
    const districts: DistrictLayoutData[] = [];
    const qms = cluster.queueManagers;
    const numQms = qms.length;

    // Evaluate the physical footprint of the largest Queue Manager district upfront
    let maxDistrictDim = 0;
    qms.forEach((qm) => {
        const columns = Math.ceil(Math.sqrt(qm.queues.length));
        const totalRows = Math.ceil(qm.queues.length / columns) || 1;
        const dim = Math.max((columns * 6) + 4, (totalRows * 6) + 4); // 6 is the dense building spacing
        if (dim > maxDistrictDim) maxDistrictDim = dim;
    });

    // Add exactly 80 units of concrete "street width" between districts
    const streetWidth = 80;
    const requiredCircumference = numQms > 1 ? (numQms * (maxDistrictDim + streetWidth)) : 0;
    const cityRadius = Math.max(90, requiredCircumference / (2 * Math.PI));

    qms.forEach((qm, index) => {
        let angle = 0;
        let distance = 0;

        if (numQms > 1) {
            angle = (Math.PI * 2 / numQms) * index;
            distance = cityRadius; // Spread out inside the city
        }

        const localX = Math.cos(angle) * distance;
        const localZ = Math.sin(angle) * distance;

        const districtAbsolute = cityCenter.add(new Vector3(localX, 0, localZ));

        const layoutResult = layoutDistrict(qm, districtAbsolute, worldSize);

        districts.push({
            qmName: qm.name,
            center: layoutResult.center,
            cpuUsagePercent: layoutResult.cpuUsagePercent,
            memoryUsagePercent: layoutResult.memoryUsagePercent,
            dimensions: layoutResult.dimensions,
            buildings: layoutResult.buildings
        });
    });

    return districts;
}
