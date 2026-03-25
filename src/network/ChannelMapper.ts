import { Vector3 } from "@babylonjs/core";
import { Channel } from "../data/TopologyTypes";
import { CityLayoutData } from "../data/LayoutTypes";

export interface HighwayLayoutData {
    channelId: string;
    fromPos: Vector3;
    toPos: Vector3;
    fromDistrictId: string;
    toDistrictId: string;
    status: Channel["status"];
    traffic: number;
    name: string;
    isLocal?: boolean;
    fromDims?: { width: number; depth: number };
    toDims?: { width: number; depth: number };
}

export function mapChannelsToHighways(channels: Channel[], cities: CityLayoutData[]): HighwayLayoutData[] {
    const highways: HighwayLayoutData[] = [];

    // Fast lookup for QM center
    const qmCenters = new Map<string, Vector3>();
    for (const city of cities) {
        for (const dist of city.districts) {
            qmCenters.set(dist.qmName, dist.center);
        }
    }

    // 1. Cross-cluster channel highways
    for (const channel of channels) {
        const fromPos = qmCenters.get(channel.fromQueueManager);
        const toPos = qmCenters.get(channel.toQueueManager);

        if (fromPos && toPos) {
            highways.push({
                channelId: `${channel.fromQueueManager}->${channel.toQueueManager}`,
                fromPos: fromPos.clone().add(new Vector3(0, 1, 0)),
                toPos: toPos.clone().add(new Vector3(0, 1, 0)),
                fromDistrictId: `${channel.fromCluster}_${channel.fromQueueManager}`,
                toDistrictId: `${channel.toCluster}_${channel.toQueueManager}`,
                status: channel.status,
                traffic: channel.traffic,
                name: `${channel.fromQueueManager} -> ${channel.toQueueManager}`
            });
        }
    }

    // 2. Intra-cluster highways connecting all QMs within the same cluster
    for (const city of cities) {
        const districts = city.districts;
        for (let i = 0; i < districts.length; i++) {
            for (let j = i + 1; j < districts.length; j++) {
                const a = districts[i];
                const b = districts[j];
                const id = `intra_${city.clusterName}_${a.qmName}_${b.qmName}`;

                // Skip if a cross-cluster channel already connects these two
                const existsCross = highways.some(h =>
                    (h.channelId === `${a.qmName}->${b.qmName}`) ||
                    (h.channelId === `${b.qmName}->${a.qmName}`)
                );
                if (existsCross) continue;

                highways.push({
                    channelId: id,
                    fromPos: a.center.clone().add(new Vector3(0, 1, 0)),
                    toPos: b.center.clone().add(new Vector3(0, 1, 0)),
                    fromDistrictId: `${city.clusterName}_${a.qmName}`,
                    toDistrictId: `${city.clusterName}_${b.qmName}`,
                    status: "RUNNING",
                    traffic: 0.15,
                    name: `${a.qmName} <-> ${b.qmName} (local)`,
                    isLocal: true,
                    fromDims: { width: a.dimensions.width, depth: a.dimensions.depth },
                    toDims: { width: b.dimensions.width, depth: b.dimensions.depth }
                });
            }
        }
    }

    return highways;
}
