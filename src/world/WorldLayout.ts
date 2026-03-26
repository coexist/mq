import { Vector3 } from "@babylonjs/core";
import { Cluster } from "../data/TopologyTypes";
import { layoutClusterCity } from "../city/ClusterCityLayout";
import { CityLayoutData } from "../data/LayoutTypes";

export interface WorldLayoutResult {
    cities: CityLayoutData[];
    recommendedWorldSize: number;
}

export function layoutWorld(clusters: Cluster[]): WorldLayoutResult {
    const cities: CityLayoutData[] = [];
    const numClusters = clusters.length;

    // Radius from center of island to place cities — larger = more spread apart
    let worldRadius = 400; 
    
    // Scale radius automatically if we have lots of clusters
    if (numClusters > 5) {
        worldRadius = 400 + (numClusters * 40);
    }
    
    let maxDistanceFound = 0;

    clusters.forEach((cluster, index) => {
        // Distribute cities in a circle around the center of the world
        // If there is only 1 city, place it at center
        let angle = 0;
        let distance = 0;
        
        if (numClusters > 1) {
            angle = (Math.PI * 2 / numClusters) * index;
            distance = worldRadius; // Could vary distance based on index or terrain noise
        }
        
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;
        // Y is elevation. We'll set it roughly, but buildings can raycast down to terrain later if needed,
        // or just rely on the general flat nature of the terrain at this radius.
        const center = new Vector3(x, 10, z);

        const districts = layoutClusterCity(cluster, center);

        districts.forEach(d => {
            const distOrigin = Vector3.Distance(new Vector3(0, 0, 0), d.center);
            // Add the half-diagonal of the district footprint so we account for
            // the outer edge of the building grid, not just the district center
            const halfDiag = Math.sqrt(
                (d.dimensions.width  * d.dimensions.width) +
                (d.dimensions.depth  * d.dimensions.depth)
            ) / 2;
            const outerEdge = distOrigin + halfDiag;
            if (outerEdge > maxDistanceFound) maxDistanceFound = outerEdge;
        });

        cities.push({
            clusterName: cluster.name,
            center,
            districts
        });
    });

    // The terrain size is a diameter (width/height), so we double the max radius and add generous padding (150 on all sides)
    const recommendedWorldSize = (maxDistanceFound * 2) + 300;

    return { cities, recommendedWorldSize };
}
