import { Scene, Vector3, MeshBuilder, AbstractMesh } from "@babylonjs/core";
import { AdvancedDynamicTexture, TextBlock, Control } from "@babylonjs/gui";
import { CityLayoutData } from "../data/LayoutTypes";

export class LabelManager {
    private adt: AdvancedDynamicTexture;
    private labels: Map<string, TextBlock> = new Map();
    private anchors: Map<string, AbstractMesh> = new Map();

    constructor(private scene: Scene) {
        this.adt = AdvancedDynamicTexture.CreateFullscreenUI("UI");
        
        // Tie into before render to update label visibility based on camera distance
        this.scene.onBeforeRenderObservable.add(() => {
            this.updateLabelsVisibility();
        });
    }

    public updateLabels(cities: CityLayoutData[]): void {
        const activeIds = new Set<string>();

        for (const city of cities) {
            // City label
            const cityId = `city_${city.clusterName}`;
            activeIds.add(cityId);
            this.upsertLabel(cityId, city.clusterName, city.center.add(new Vector3(0, 20, 0)), true);

            for (const district of city.districts) {
                // District label
                const distId = `dist_${district.qmName}`;
                activeIds.add(distId);
                this.upsertLabel(distId, district.qmName, district.center.add(new Vector3(0, 10, 0)), false);
            }
        }

        // Cleanup removed
        for (const [id, label] of this.labels.entries()) {
            if (!activeIds.has(id)) {
                label.dispose();
                this.labels.delete(id);
                const anchor = this.anchors.get(id);
                if (anchor) {
                    anchor.dispose();
                    this.anchors.delete(id);
                }
            }
        }
    }

    private upsertLabel(id: string, text: string, position: Vector3, isCity: boolean): void {
        let label = this.labels.get(id);
        if (!label) {
            label = new TextBlock();
            label.text = text;
            label.color = "white";
            label.fontSize = isCity ? 24 : 14;
            label.outlineWidth = 4;
            label.outlineColor = "black";
            label.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_CENTER;
            label.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_CENTER;
            
            const anchor = MeshBuilder.CreateBox("anchor_" + id, {size: 0.1}, this.scene);
            anchor.isVisible = false;
            anchor.position = position;
            this.anchors.set(id, anchor);

            this.adt.addControl(label);
            label.linkWithMesh(anchor);
            this.labels.set(id, label);

            // Storing metadata for the visibility check
            (label as any)._isCity = isCity;
        } else {
            // Update position if it moved
            const anchor = this.anchors.get(id);
            if (anchor) {
                anchor.position = position;
            }
        }
    }

    private updateLabelsVisibility(): void {
        const camera = this.scene.activeCamera;
        if (!camera) return;

        const camPos = camera.globalPosition;

        for (const [id, label] of this.labels.entries()) {
            const anchor = this.anchors.get(id);
            if (!anchor) continue;

            const worldPos = anchor.position;
            const isCity = (label as any)._isCity as boolean;

            const dist = Vector3.Distance(camPos, worldPos);

            // Visibility ranges
            // Cities visible from afar, hidden when too close
            // Districts hidden from afar, visible when medium/close
            
            let isVisible = true;
            if (isCity) {
                // Fade out / hide when closer than 100 units
                isVisible = dist > 80;
            } else {
                // Districts visible only when closer than 200 units
                isVisible = dist < 200;
            }

            label.isVisible = isVisible;
        }
    }
}
