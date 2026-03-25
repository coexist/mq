import { Vector3 } from "@babylonjs/core";
import { HighwayLayoutData } from "./ChannelMapper";

export interface LocalRoadEndpoints {
    from: Vector3;
    to: Vector3;
    direction: Vector3;
    length: number;
}

export function computeLocalRoadEndpoints(hw: HighwayLayoutData): LocalRoadEndpoints | null {
    if (!hw.isLocal) return null;

    const centerA = hw.fromPos.clone();
    const centerB = hw.toPos.clone();
    const dx = centerB.x - centerA.x;
    const dz = centerB.z - centerA.z;
    const len2D = Math.sqrt(dx * dx + dz * dz);
    if (len2D < 2) return null;

    const dirX = dx / len2D;
    const dirZ = dz / len2D;
    const halfA = hw.fromDims ? Math.max(hw.fromDims.width, hw.fromDims.depth) / 2 : 0;
    const halfB = hw.toDims ? Math.max(hw.toDims.width, hw.toDims.depth) / 2 : 0;

    const from = new Vector3(centerA.x + dirX * halfA, centerA.y, centerA.z + dirZ * halfA);
    const to = new Vector3(centerB.x - dirX * halfB, centerB.y, centerB.z - dirZ * halfB);

    return {
        from,
        to,
        direction: new Vector3(dirX, 0, dirZ),
        length: Vector3.Distance(from, to)
    };
}
