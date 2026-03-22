import { Vector3 } from "@babylonjs/core";
import { Channel } from "../data/TopologyTypes";
import { CityLayoutData } from "../data/LayoutTypes";

export interface HighwayLayoutData {
    channelId: string;
    fromPos: Vector3;
    toPos: Vector3;
    status: Channel["status"];
    traffic: number;
    name: string;
}

export function mapChannelsToHighways(channels: Channel[], cities: CityLayoutData[]): HighwayLayoutData[] {
    const highways: HighwayLayoutData[] = [];

    // Fast lookup for QM center
    const qmCenters = new Map<string, Vector3>();
    for (const city of cities) {
        for (const dist of city.districts) {
            // Composite key matching what the channels specify, or assume cross-cluster QM names are unique
            // Based on JSON, QM names appear unique in the mock, but safely we can store by name
            qmCenters.set(dist.qmName, dist.center);     
        }
    }

    for (const channel of channels) {
        const fromPos = qmCenters.get(channel.fromQueueManager);
        const toPos = qmCenters.get(channel.toQueueManager);

        if (fromPos && toPos) {
            highways.push({
                channelId: `${channel.fromQueueManager}->${channel.toQueueManager}`,
                fromPos: fromPos.clone().add(new Vector3(0, 1, 0)), // Slightly above ground
                toPos: toPos.clone().add(new Vector3(0, 1, 0)),
                status: channel.status,
                traffic: channel.traffic,
                name: `${channel.fromQueueManager} -> ${channel.toQueueManager}`
            });
        }
    }

    return highways;
}
