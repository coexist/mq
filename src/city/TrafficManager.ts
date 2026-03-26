import { Scene, Mesh, MeshBuilder, StandardMaterial, Color3, InstancedMesh, Vector3, Quaternion } from "@babylonjs/core";
import { CityLayoutData, DistrictLayoutData } from "../data/LayoutTypes";
import { MeshWithCity } from "./BuildingManager";
import { HighwayLayoutData } from "../network/ChannelMapper";
import { computeLocalRoadEndpoints } from "../network/LocalRoadGeometry";

interface CarData {
    mesh: InstancedMesh;
    active: boolean;
    districtName: string;
    axis: "X" | "Z";
    speed: number;
    min: number;
    max: number;
    fixedCoord: number;
    baseY: number;
}

interface ConnectorCarData {
    mesh: InstancedMesh;
    active: boolean;
    roadId: string;
    from: Vector3;
    to: Vector3;
    lateralOffset: Vector3;
    progress: number;
    speed: number;
}

export class TrafficManager {
    private carPool: CarData[] = [];
    private connectorPool: ConnectorCarData[] = [];
    private baseMeshes: Mesh[] = [];
    private activeDistricts: Set<string> = new Set();
    private activeConnectorRoads: Set<string> = new Set();

    constructor(private scene: Scene) {
        this.createBaseMeshes();

        for (let i = 0; i < 300; i++) {
            const baseMesh = this.baseMeshes[i % this.baseMeshes.length];
            const instance = baseMesh.createInstance(`car_${i}`);
            instance.isVisible = false;

            this.carPool.push({
                mesh: instance,
                active: false,
                districtName: "",
                axis: "X",
                speed: 0,
                min: 0,
                max: 0,
                fixedCoord: 0,
                baseY: 0
            });
        }

        for (let i = 0; i < 120; i++) {
            const baseMesh = this.baseMeshes[i % this.baseMeshes.length];
            const instance = baseMesh.createInstance(`connector_car_${i}`);
            instance.isVisible = false;

            this.connectorPool.push({
                mesh: instance,
                active: false,
                roadId: "",
                from: Vector3.Zero(),
                to: Vector3.Zero(),
                lateralOffset: Vector3.Zero(),
                progress: 0,
                speed: 0
            });
        }
    }

    private createBaseMeshes() {
        const colors = [
            new Color3(0.8, 0.1, 0.1),
            new Color3(0.1, 0.5, 0.8),
            new Color3(0.9, 0.9, 0.9),
            new Color3(0.2, 0.8, 0.2),
            new Color3(0.9, 0.7, 0.1)
        ];

        colors.forEach((c, idx) => {
            const box = MeshBuilder.CreateBox(`baseCar_${idx}`, { width: 3.0, height: 1.2, depth: 1.8 }, this.scene);
            const mat = new StandardMaterial(`baseCarMat_${idx}`, this.scene);
            mat.diffuseColor = c;
            mat.specularColor = new Color3(0.5, 0.5, 0.5);
            mat.emissiveColor = c.scale(0.4);
            box.material = mat;
            box.isVisible = false;
            this.baseMeshes.push(box);
        });
    }

    public syncPool(
        districts: Map<string, MeshWithCity>,
        currentTier: "FAR" | "MEDIUM" | "CLOSE",
        cityLayouts: CityLayoutData[],
        highways: HighwayLayoutData[]
    ) {
        if (currentTier === "FAR") {
            if (this.activeDistricts.size > 0) {
                this.carPool.forEach(c => { c.active = false; c.mesh.isVisible = false; });
                this.activeDistricts.clear();
            }
            if (this.activeConnectorRoads.size > 0) {
                this.connectorPool.forEach(c => { c.active = false; c.mesh.isVisible = false; });
                this.activeConnectorRoads.clear();
            }
            return;
        }

        const newlyActive = new Set<string>();
        districts.forEach((entry, districtId) => {
            if (entry.mesh.isVisible) newlyActive.add(districtId);
        });

        this.carPool.forEach(car => {
            if (car.active && !newlyActive.has(car.districtName)) {
                car.active = false;
                car.mesh.isVisible = false;
            }
        });

        const carsPerVisibleDistrict = Math.floor(Math.min(30, this.carPool.length / Math.max(1, newlyActive.size)));
        const districtDataMap = new Map<string, DistrictLayoutData>();

        cityLayouts.forEach(city => {
            city.districts.forEach(d => {
                districtDataMap.set(`${city.clusterName}_${d.qmName}`, d);
            });
        });

        newlyActive.forEach(districtId => {
            if (this.activeDistricts.has(districtId)) return;

            const data = districtDataMap.get(districtId);
            if (!data) return;

            const cols = Math.round((data.dimensions.width - 4) / 6);
            const rows = Math.round((data.dimensions.depth - 4) / 6);
            const minX = data.center.x - data.dimensions.width / 2 + 2;
            const maxX = data.center.x + data.dimensions.width / 2 - 2;
            const minZ = data.center.z - data.dimensions.depth / 2 + 2;
            const maxZ = data.center.z + data.dimensions.depth / 2 - 2;
            const baseY = data.center.y + 1.25;

            let carsAllocated = 0;
            for (let i = 0; i < this.carPool.length; i++) {
                if (carsAllocated >= carsPerVisibleDistrict) break;

                const car = this.carPool[i];
                if (car.active) continue;

                car.active = true;
                car.mesh.isVisible = true;
                car.districtName = districtId;
                car.baseY = baseY;

                if (Math.random() > 0.5 && rows > 0) {
                    car.axis = "X";
                    const r = Math.floor(Math.random() * (rows + 1));
                    car.fixedCoord = minZ + (r * 6);
                    car.min = minX;
                    car.max = maxX;
                    car.speed = (Math.random() * 10 + 10) * (Math.random() > 0.5 ? 1 : -1);

                    car.mesh.position.set(minX + Math.random() * (maxX - minX), baseY, car.fixedCoord);
                    car.mesh.rotation.y = car.speed > 0 ? 0 : Math.PI;
                } else if (cols > 0) {
                    car.axis = "Z";
                    const c = Math.floor(Math.random() * (cols + 1));
                    car.fixedCoord = minX + (c * 6);
                    car.min = minZ;
                    car.max = maxZ;
                    car.speed = (Math.random() * 10 + 10) * (Math.random() > 0.5 ? 1 : -1);

                    car.mesh.position.set(car.fixedCoord, baseY, minZ + Math.random() * (maxZ - minZ));
                    car.mesh.rotation.y = car.speed > 0 ? Math.PI / 2 : -Math.PI / 2;
                }

                carsAllocated++;
            }
        });

        this.activeDistricts = newlyActive;
        this.syncConnectorCars(districts, highways);
    }

    private syncConnectorCars(districts: Map<string, MeshWithCity>, highways: HighwayLayoutData[]): void {
        const visibleConnectors = highways.filter(hw => {
            if (!hw.isLocal) return false;
            const fromDistrict = districts.get(hw.fromDistrictId);
            const toDistrict = districts.get(hw.toDistrictId);
            return !!fromDistrict?.mesh.isVisible && !!toDistrict?.mesh.isVisible;
        });

        const visibleConnectorIds = new Set(visibleConnectors.map(hw => hw.channelId));
        this.connectorPool.forEach(car => {
            if (car.active && !visibleConnectorIds.has(car.roadId)) {
                car.active = false;
                car.mesh.isVisible = false;
            }
        });

        visibleConnectors.forEach(hw => {
            if (this.activeConnectorRoads.has(hw.channelId)) return;

            const endpoints = computeLocalRoadEndpoints(hw);
            if (!endpoints || endpoints.length < 12) return;

            const inwardOffset = 6;
            const start = endpoints.from.add(endpoints.direction.scale(inwardOffset));
            const end = endpoints.to.subtract(endpoints.direction.scale(inwardOffset));
            const laneVector = end.subtract(start);
            if (laneVector.length() < 10) return;

            const perpendicular = new Vector3(-endpoints.direction.z, 0, endpoints.direction.x);
            const roadHeightOffset = 0.72;
            let spawned = 0;

            for (const car of this.connectorPool) {
                if (spawned >= 2) break;
                if (car.active) continue;

                const direction = spawned === 0 ? 1 : -1;
                car.active = true;
                car.mesh.isVisible = true;
                car.roadId = hw.channelId;
                car.from = direction > 0 ? start.clone() : end.clone();
                car.to = direction > 0 ? end.clone() : start.clone();
                car.lateralOffset = perpendicular.scale(direction > 0 ? -2.5 : 2.5);
                car.progress = Math.random();
                car.speed = 0.08 + (Math.random() * 0.08);

                const pos = Vector3.Lerp(car.from, car.to, car.progress).add(car.lateralOffset);
                car.mesh.position.set(pos.x, pos.y + roadHeightOffset, pos.z);
                this.applyConnectorOrientation(car);

                spawned++;
            }
        });

        this.activeConnectorRoads = visibleConnectorIds;
    }

    public tick(deltaTime: number) {
        const timeFactor = deltaTime / 1000;

        this.carPool.forEach(car => {
            if (!car.active) return;

            if (car.axis === "X") {
                car.mesh.position.x += car.speed * timeFactor;
                if (car.speed > 0 && car.mesh.position.x > car.max) {
                    car.mesh.position.x = car.min;
                } else if (car.speed < 0 && car.mesh.position.x < car.min) {
                    car.mesh.position.x = car.max;
                }
            } else {
                car.mesh.position.z += car.speed * timeFactor;
                if (car.speed > 0 && car.mesh.position.z > car.max) {
                    car.mesh.position.z = car.min;
                } else if (car.speed < 0 && car.mesh.position.z < car.min) {
                    car.mesh.position.z = car.max;
                }
            }
        });

        this.connectorPool.forEach(car => {
            if (!car.active) return;

            car.progress += car.speed * timeFactor;
            if (car.progress > 1) car.progress -= 1;

            const pos = Vector3.Lerp(car.from, car.to, car.progress).add(car.lateralOffset);
            car.mesh.position.set(pos.x, pos.y + 0.72, pos.z);
            this.applyConnectorOrientation(car);
        });
    }

    private applyConnectorOrientation(car: ConnectorCarData): void {
        const xAxis = car.to.subtract(car.from);
        if (xAxis.lengthSquared() < 0.0001) return;
        xAxis.normalize();

        let referenceUp = Vector3.UpReadOnly;
        let zAxis = Vector3.Cross(xAxis, referenceUp);
        if (zAxis.lengthSquared() < 0.0001) {
            referenceUp = Vector3.Forward();
            zAxis = Vector3.Cross(xAxis, referenceUp);
        }

        zAxis.normalize();
        const yAxis = Vector3.Cross(zAxis, xAxis).normalize();

        if (!car.mesh.rotationQuaternion) {
            car.mesh.rotationQuaternion = new Quaternion();
        }

        // Cars are modeled with their long axis along local +X, so build a full
        // orthonormal basis with road tangent as the X axis.
        Quaternion.RotationQuaternionFromAxisToRef(xAxis, yAxis, zAxis, car.mesh.rotationQuaternion);
        car.mesh.rotation.set(0, 0, 0);
    }
}
