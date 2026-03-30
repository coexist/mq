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
    // Reduced base radius to make land feel tighter for fewer clusters
    let worldRadius = 300; 
    
    // Scale radius automatically if we have lots of clusters
    if (numClusters > 4) {
        worldRadius = 300 + (numClusters * 50);
    }
    
    let maxDistanceFound = 0;

    // First pass: Rapidly calculate outer perimeter bounds based on footprint algorithms
    clusters.forEach((cluster) => {
        let distance = (numClusters > 1) ? worldRadius : 0;
        
        // Emulate ClusterCityLayout dimension sweep
        let maxDistrictDim = 0;
        cluster.queueManagers.forEach(qm => {
            const columns = Math.ceil(Math.sqrt(qm.queues.length));
            const totalRows = Math.ceil(qm.queues.length / columns) || 1;
            const dim = Math.max((columns * 6) + 4, (totalRows * 6) + 4);
            if (dim > maxDistrictDim) maxDistrictDim = dim;
        });

        const streetWidth = 80;
        const requiredCircumference = cluster.queueManagers.length > 1 ? cluster.queueManagers.length * (maxDistrictDim + streetWidth) : 0;
        const cityRadius = Math.max(90, requiredCircumference / (2 * Math.PI));

        // The maximum radius this cluster will geometrically branch outwards
        const outerEdge = distance + cityRadius + (maxDistrictDim / 2);
        if (outerEdge > maxDistanceFound) maxDistanceFound = outerEdge;
    });

    // To ensure the terrain generator's coastline drop-off happens strictly outside our limits
    const padding = 150;
    const recommendedWorldSize = Math.ceil((maxDistanceFound + padding) / 0.36);

    // Second pass: Actually place geometry perfectly bound to that physical world size 
    clusters.forEach((cluster, index) => {
        let angle = 0;
        let distance = 0;
        
        if (numClusters > 1) {
            angle = (Math.PI * 2 / numClusters) * index;
            distance = worldRadius; 
        }
        
        const x = Math.cos(angle) * distance;
        const z = Math.sin(angle) * distance;
        // Seed center Y, DistrictLayout overrides it independently during geometry instantiation
        const center = new Vector3(x, 10, z);

        // Crucial: Pass the strictly determined worldSize downward so the noise sampling frequencies perfectly sync
        const districts = layoutClusterCity(cluster, center, recommendedWorldSize);

        cities.push({
            clusterName: cluster.name,
            center,
            districts
        });
    });

    return { cities, recommendedWorldSize };
}
