import { Scene, Color4, Color3, HemisphericLight, DirectionalLight, DefaultRenderingPipeline } from "@babylonjs/core";

export type ThemeName = "night" | "day" | "pastel";

export interface SceneTheme {
    name: ThemeName;
    label: string;
    // Scene
    clearColor: Color4;
    // Ambient light
    ambientIntensity: number;
    ambientColor: Color3;
    ambientGroundColor: Color3;
    // Directional (sun/moon) light
    dirIntensity: number;
    dirColor: Color3;
    // Ocean
    oceanDiffuse: Color3;
    oceanEmissive: Color3;
    oceanAlpha: number;
    cloudDiffuse: Color3;
    cloudEmissive: Color3;
    cloudAlpha: number;
    // Bloom
    bloomWeight: number;
    bloomThreshold: number;
    // UI accent color (hex, used by Overlay)
    uiAccent: string;
    uiBackground: string;
}

export const THEMES: Record<ThemeName, SceneTheme> = {
    night: {
        name: "night",
        label: "🌙 Night",
        clearColor: new Color4(0.02, 0.05, 0.1, 1),
        ambientIntensity: 0.2,
        ambientColor: new Color3(0.3, 0.3, 0.5),
        ambientGroundColor: new Color3(0.05, 0.05, 0.1),
        dirIntensity: 0.8,
        dirColor: new Color3(0.8, 0.8, 1.0),   // Cool bluish moonlight
        oceanDiffuse: new Color3(0.05, 0.15, 0.35),
        oceanEmissive: new Color3(0.01, 0.03, 0.08),
        oceanAlpha: 0.9,
        cloudDiffuse: new Color3(0.8, 0.86, 0.96),
        cloudEmissive: new Color3(0.2, 0.24, 0.32),
        cloudAlpha: 0.78,
        bloomWeight: 0.8,
        bloomThreshold: 0.6,
        uiAccent: "#44aaff",
        uiBackground: "rgba(10,15,25,0.88)",
    },
    day: {
        name: "day",
        label: "☀️ Day",
        clearColor: new Color4(0.53, 0.81, 0.98, 1),   // Sky blue
        ambientIntensity: 0.9,
        ambientColor: new Color3(1.0, 0.98, 0.9),
        ambientGroundColor: new Color3(0.4, 0.55, 0.3),
        dirIntensity: 2.0,
        dirColor: new Color3(1.0, 0.95, 0.8),           // Warm sunlight
        oceanDiffuse: new Color3(0.1, 0.45, 0.7),
        oceanEmissive: new Color3(0.02, 0.08, 0.15),
        oceanAlpha: 0.92,
        cloudDiffuse: new Color3(1.0, 1.0, 1.0),
        cloudEmissive: new Color3(0.28, 0.3, 0.32),
        cloudAlpha: 0.92,
        bloomWeight: 0.3,
        bloomThreshold: 0.85,
        uiAccent: "#0066cc",
        uiBackground: "rgba(240,248,255,0.88)",
    },
    pastel: {
        name: "pastel",
        label: "🌸 Pastel",
        clearColor: new Color4(0.95, 0.88, 0.95, 1),   // Soft lavender
        ambientIntensity: 0.75,
        ambientColor: new Color3(1.0, 0.9, 1.0),
        ambientGroundColor: new Color3(0.8, 0.9, 0.8),
        dirIntensity: 1.2,
        dirColor: new Color3(1.0, 0.9, 0.95),           // Rosy warm light
        oceanDiffuse: new Color3(0.4, 0.65, 0.85),
        oceanEmissive: new Color3(0.05, 0.1, 0.15),
        oceanAlpha: 0.88,
        cloudDiffuse: new Color3(1.0, 0.95, 0.98),
        cloudEmissive: new Color3(0.35, 0.28, 0.34),
        cloudAlpha: 0.86,
        bloomWeight: 0.5,
        bloomThreshold: 0.7,
        uiAccent: "#cc44aa",
        uiBackground: "rgba(255,240,255,0.88)",
    },
};

export class ThemeManager {
    private currentTheme: ThemeName = "night";
    private onChangeCallbacks: Array<(theme: SceneTheme) => void> = [];

    constructor(private scene: Scene) {}

    public getTheme(): SceneTheme {
        return THEMES[this.currentTheme];
    }

    public apply(name: ThemeName): void {
        this.currentTheme = name;
        const theme = THEMES[name];

        // ── Scene background ──────────────────────────────────────────────────
        this.scene.clearColor = theme.clearColor;

        // ── Lighting ──────────────────────────────────────────────────────────
        const ambient = this.scene.getLightByName("ambientLight") as HemisphericLight | null;
        if (ambient) {
            ambient.intensity = theme.ambientIntensity;
            ambient.diffuse   = theme.ambientColor;
            ambient.groundColor = theme.ambientGroundColor;
        }

        const dir = this.scene.getLightByName("dirLight") as DirectionalLight | null;
        if (dir) {
            dir.intensity = theme.dirIntensity;
            dir.diffuse   = theme.dirColor;
        }

        // ── Ocean ─────────────────────────────────────────────────────────────
        const oceanMat = this.scene.getMaterialByName("oceanMat");
        if (oceanMat && (oceanMat as any).diffuseColor !== undefined) {
            const mat = oceanMat as any; // StandardMaterial
            mat.diffuseColor  = theme.oceanDiffuse;
            mat.emissiveColor = theme.oceanEmissive;
            mat.alpha         = theme.oceanAlpha;
        }

        const cloudMat = this.scene.getMaterialByName("cloudMat");
        if (cloudMat && (cloudMat as any).diffuseColor !== undefined) {
            const mat = cloudMat as any;
            mat.diffuseColor = theme.cloudDiffuse;
            mat.emissiveColor = theme.cloudEmissive;
            mat.alpha = theme.cloudAlpha;
        }

        // ── Bloom pipeline ────────────────────────────────────────────────────
        // Walk all post-process render pipelines looking for ours
        const rpmgr = (this.scene as any)._postProcessRenderPipelineManager;
        if (rpmgr) {
            const pipeline: DefaultRenderingPipeline | undefined =
                Object.values(rpmgr._renderPipelines ?? {}).find(
                    (p: any) => p instanceof DefaultRenderingPipeline
                ) as DefaultRenderingPipeline | undefined;
            if (pipeline) {
                pipeline.bloomWeight    = theme.bloomWeight;
                pipeline.bloomThreshold = theme.bloomThreshold;
            }
        }

        // Notify listeners (e.g. Overlay re-styles itself)
        this.onChangeCallbacks.forEach(cb => cb(theme));
    }

    public onChange(cb: (theme: SceneTheme) => void): void {
        this.onChangeCallbacks.push(cb);
    }

    public cycle(): ThemeName {
        const order: ThemeName[] = ["night", "day", "pastel"];
        const next = order[(order.indexOf(this.currentTheme) + 1) % order.length];
        this.apply(next);
        return next;
    }
}
