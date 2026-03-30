import { Vector3 } from "@babylonjs/core";

export interface CityLayoutData {
    clusterName: string;
    center: Vector3;
    districts: DistrictLayoutData[];
}

export interface DistrictLayoutData {
    qmName: string;
    center: Vector3; // Adding this to resolve the TS error
    cpuUsagePercent: number;
    memoryUsagePercent: number;
    dimensions: {
        width: number;
        depth: number;
        height: number;
    };
    buildings: BuildingLayoutData[];
}

export interface BuildingLayoutData {
    queueName: string;
    position: Vector3;
    // Data refs for rendering
    capacity: number;
    depth: number;
    age: number;
    parentQm: string;
}
