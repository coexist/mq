import { Scene, Mesh, MeshBuilder, Vector3, Color3, PBRMaterial, Curve3, StandardMaterial, LinesMesh } from "@babylonjs/core";
import { HighwayLayoutData } from "./ChannelMapper";
import { computeLocalRoadEndpoints } from "./LocalRoadGeometry";

export class HighwayRenderer {
    private links = new Map<string, Mesh>();
    private materials = new Map<string, PBRMaterial>();
    private roadMaterial: StandardMaterial | null = null;

    constructor(private scene: Scene) {}

    public updateHighways(highways: HighwayLayoutData[]): void {
        const activeIds = new Set<string>();

        for (const hw of highways) {
            activeIds.add(hw.channelId);

            if (!this.links.has(hw.channelId)) {
                if (hw.isLocal) {
                    this.createRoad(hw);
                } else {
                    this.createHighway(hw);
                }
            } else {
                this.updateHighwayState(this.links.get(hw.channelId)!, hw);
            }
        }

        for (const [id, mesh] of this.links.entries()) {
            if (!activeIds.has(id)) {
                mesh.dispose();
                this.links.delete(id);
            }
        }
    }

    private createRoad(hw: HighwayLayoutData): void {
        const endpoints = computeLocalRoadEndpoints(hw);
        if (!endpoints || endpoints.length < 2) return;

        const from = endpoints.from;
        const to = endpoints.to;
        const roadDist = endpoints.length;
        const dirX = endpoints.direction.x;
        const dirZ = endpoints.direction.z;
        const perpX = -dirZ;
        const perpZ = dirX;
        const roadWidth = 20;
        const halfW = roadWidth / 2;
        const segments = Math.max(10, Math.ceil(roadDist / 5));

        const root = MeshBuilder.CreateBox(`${hw.channelId}_root`, { size: 0.1 }, this.scene);
        root.isVisible = false;
        root.isPickable = false;

        const leftPath: Vector3[] = [];
        const rightPath: Vector3[] = [];
        const centerPath: Vector3[] = [];

        for (let i = 0; i <= segments; i++) {
            const t = i / segments;
            const cx = from.x + (to.x - from.x) * t;
            const cy = from.y + (to.y - from.y) * t;
            const cz = from.z + (to.z - from.z) * t;
            const center = new Vector3(cx, cy, cz);

            centerPath.push(center);
            leftPath.push(new Vector3(cx + perpX * halfW, cy, cz + perpZ * halfW));
            rightPath.push(new Vector3(cx - perpX * halfW, cy, cz - perpZ * halfW));
        }

        const road = MeshBuilder.CreateRibbon(hw.channelId, {
            pathArray: [leftPath, rightPath],
            sideOrientation: Mesh.DOUBLESIDE,
            updatable: false
        }, this.scene);

        if (!this.roadMaterial) {
            this.roadMaterial = new StandardMaterial("roadMat", this.scene);
            this.roadMaterial.diffuseColor = new Color3(0.12, 0.12, 0.12);
            this.roadMaterial.specularColor = new Color3(0.04, 0.04, 0.04);
            this.roadMaterial.emissiveColor = new Color3(0.03, 0.03, 0.04);
        }

        road.material = this.roadMaterial;
        road.metadata = { type: "channel", name: hw.name, status: hw.status, traffic: hw.traffic };
        road.parent = root;

        this.addLaneDividers(root, centerPath, perpX, perpZ);
        this.links.set(hw.channelId, root);
    }

    private addLaneDividers(root: Mesh, centerPath: Vector3[], perpX: number, perpZ: number): void {
        const offsets = [-5, 0, 5];

        offsets.forEach((offset, index) => {
            const dividerPath = centerPath.map(point => new Vector3(
                point.x + (perpX * offset),
                point.y + 0.08,
                point.z + (perpZ * offset)
            ));

            const divider = MeshBuilder.CreateDashedLines(`${root.name}_divider_${index}`, {
                points: dividerPath,
                dashSize: 5,
                gapSize: 5,
                dashNb: Math.max(8, Math.floor(dividerPath.length * 1.5))
            }, this.scene) as LinesMesh;

            divider.color = index === 1 ? new Color3(0.95, 0.85, 0.35) : new Color3(0.92, 0.92, 0.92);
            divider.alpha = 0.95;
            divider.isPickable = false;
            divider.parent = root;
        });
    }

    private createHighway(hw: HighwayLayoutData): void {
        const distance = Vector3.Distance(hw.fromPos, hw.toPos);
        const midPoint = Vector3.Center(hw.fromPos, hw.toPos);
        midPoint.y += Math.max(10, distance * 0.2);

        const bezier = Curve3.CreateQuadraticBezier(hw.fromPos, midPoint, hw.toPos, 20);

        const tube = MeshBuilder.CreateTube(hw.channelId, {
            path: bezier.getPoints(),
            radius: 0.2 + (hw.traffic * 1.5),
            updatable: true
        }, this.scene);

        tube.metadata = { type: "channel", name: hw.name, status: hw.status, traffic: hw.traffic };
        this.updateHighwayState(tube, hw);
        this.links.set(hw.channelId, tube);
    }

    private updateHighwayState(mesh: Mesh, hw: HighwayLayoutData): void {
        if (hw.isLocal) return;

        let mat = this.materials.get(hw.status);
        if (!mat) {
            mat = new PBRMaterial(`hw_pbr_${hw.status}`, this.scene);

            let color = new Color3(1, 1, 1);
            if (hw.status === "RUNNING") color = new Color3(0.0, 0.8, 1.0);
            if (hw.status === "WARNING") color = new Color3(1.0, 0.6, 0.0);
            if (hw.status === "STOPPED" || hw.status === "ERROR") color = new Color3(1.0, 0.0, 0.0);

            mat.albedoColor = new Color3(0.1, 0.1, 0.1);
            mat.metallic = 0.5;
            mat.roughness = 0.3;
            mat.emissiveColor = color;
            mat.emissiveIntensity = 2.0;

            this.materials.set(hw.status, mat);
        }

        mesh.metadata = { type: "channel", name: hw.name, status: hw.status, traffic: hw.traffic };
        mesh.material = mat;
    }
}
