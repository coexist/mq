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
    tempPosition: Vector3;
    tempXAxis: Vector3;
    tempYAxis: Vector3;
    tempZAxis: Vector3;
}

export class TrafficManager {
    private carPool: CarData[] = [];
    private connectorPool: ConnectorCarData[] = [];
    private baseMeshes: Mesh[] = [];
    private activeDistricts: Set<string> = new Set();
    private activeConnectorRoads: Set<string> = new Set();
    private readonly tempSpawnStart = Vector3.Zero();
    private readonly tempSpawnEnd = Vector3.Zero();
    private readonly tempSpawnDirection = Vector3.Zero();
    private readonly tempSpawnPerpendicular = Vector3.Zero();
    private readonly tempSpawnLaneVector = Vector3.Zero();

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
                speed: 0,
                tempPosition: Vector3.Zero(),
                tempXAxis: Vector3.Zero(),
                tempYAxis: Vector3.Zero(),
                tempZAxis: Vector3.Zero()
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
            endpoints.direction.scaleToRef(inwardOffset, this.tempSpawnDirection);
            const start = this.tempSpawnStart;
            endpoints.from.addToRef(this.tempSpawnDirection, start);

            const end = this.tempSpawnEnd;
            endpoints.to.subtractToRef(this.tempSpawnDirection, end);

            end.subtractToRef(start, this.tempSpawnLaneVector);
            if (this.tempSpawnLaneVector.length() < 10) return;

            this.tempSpawnPerpendicular.set(-endpoints.direction.z, 0, endpoints.direction.x);
            const roadHeightOffset = 0.72;
            let spawned = 0;

            for (const car of this.connectorPool) {
                if (spawned >= 2) break;
                if (car.active) continue;

                const direction = spawned === 0 ? 1 : -1;
                car.active = true;
                car.mesh.isVisible = true;
                car.roadId = hw.channelId;
                if (direction > 0) {
                    car.from.copyFrom(start);
                    car.to.copyFrom(end);
                } else {
                    car.from.copyFrom(end);
                    car.to.copyFrom(start);
                }
                car.lateralOffset.copyFrom(this.tempSpawnPerpendicular);
                car.lateralOffset.scaleInPlace(direction > 0 ? -2.5 : 2.5);
                car.progress = Math.random();
                car.speed = 0.08 + (Math.random() * 0.08);

                Vector3.LerpToRef(car.from, car.to, car.progress, car.tempPosition);
                car.tempPosition.addInPlace(car.lateralOffset);
                car.mesh.position.set(car.tempPosition.x, car.tempPosition.y + roadHeightOffset, car.tempPosition.z);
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

            Vector3.LerpToRef(car.from, car.to, car.progress, car.tempPosition);
            car.tempPosition.addInPlace(car.lateralOffset);
            car.mesh.position.set(car.tempPosition.x, car.tempPosition.y + 0.72, car.tempPosition.z);
            this.applyConnectorOrientation(car);
        });
    }

    private applyConnectorOrientation(car: ConnectorCarData): void {
        car.to.subtractToRef(car.from, car.tempXAxis);
        if (car.tempXAxis.lengthSquared() < 0.0001) return;
        car.tempXAxis.normalize();

        let referenceUp = Vector3.UpReadOnly;
        Vector3.CrossToRef(car.tempXAxis, referenceUp, car.tempZAxis);
        if (car.tempZAxis.lengthSquared() < 0.0001) {
            referenceUp = Vector3.Forward();
            Vector3.CrossToRef(car.tempXAxis, referenceUp, car.tempZAxis);
        }

        car.tempZAxis.normalize();
        Vector3.CrossToRef(car.tempZAxis, car.tempXAxis, car.tempYAxis);
        car.tempYAxis.normalize();

        if (!car.mesh.rotationQuaternion) {
            car.mesh.rotationQuaternion = new Quaternion();
        }

        // Cars are modeled with their long axis along local +X, so build a full
        // orthonormal basis with road tangent as the X axis.
        Quaternion.RotationQuaternionFromAxisToRef(car.tempXAxis, car.tempYAxis, car.tempZAxis, car.mesh.rotationQuaternion);
        car.mesh.rotation.set(0, 0, 0);
    }
}
