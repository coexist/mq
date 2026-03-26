import { Vector3 } from "@babylonjs/core";
import { Cluster } from "../data/TopologyTypes";
import { layoutDistrict } from "./DistrictLayout";
import { DistrictLayoutData } from "../data/LayoutTypes";

export function layoutClusterCity(cluster: Cluster, cityCenter: Vector3, worldSize: number = 500): DistrictLayoutData[] {
    const districts: DistrictLayoutData[] = [];
    const qms = cluster.queueManagers;
    const numQms = qms.length;

    // City size depends on number of districts (queue managers)
    // We can place them in a smaller circle or grid around the city center
    const cityRadius = 50;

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
            dimensions: layoutResult.dimensions,
            buildings: layoutResult.buildings
        });
    });

    return districts;
}
