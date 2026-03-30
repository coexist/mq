export interface Queue {
    name: string;
    capacity: number;
    depth: number;
    oldestMessageAgeSeconds: number;
}

export interface QueueManager {
    name: string;
    cpuUsagePercent: number;
    memoryUsagePercent: number;
    queues: Queue[];
}

export interface Cluster {
    name: string;
    queueManagers: QueueManager[];
}

export interface Channel {
    fromCluster: string;
    fromQueueManager: string;
    toCluster: string;
    toQueueManager: string;
    status: "RUNNING" | "WARNING" | "STOPPED" | "ERROR";
    traffic: number;
}

export interface TopologyData {
    timestamp: string;
    clusters: Cluster[];
    channels: Channel[];
}
