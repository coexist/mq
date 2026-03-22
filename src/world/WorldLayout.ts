import { Vector3 } from "@babylonjs/core";
import { Cluster } from "../data/TopologyTypes";
import { layoutClusterCity } from "../city/ClusterCityLayout";
import { CityLayoutData } from "../data/LayoutTypes";

export function layoutWorld(clusters: Cluster[]): CityLayoutData[] {
    const cities: CityLayoutData[] = [];
    const numClusters = clusters.length;

    // Radius from center of island to place cities
    // Depends on how many clusters there are
    const worldRadius = 150; 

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

        cities.push({
            clusterName: cluster.name,
            center,
            districts
        });
    });

    return cities;
}
