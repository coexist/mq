import { SceneTheme } from "./ThemeManager";

export class Overlay {
    private container: HTMLElement;
    private onThemeToggle?: () => void;

    constructor() {
        this.container = document.getElementById("ui-layer") as HTMLElement;
        this.renderInitial();
    }

    public setThemeToggleCallback(cb: () => void): void {
        this.onThemeToggle = cb;
        const btn = document.getElementById("theme-btn");
        if (btn) btn.onclick = () => this.onThemeToggle?.();
    }

    private renderInitial(): void {
        this.container.innerHTML = `
            <div id="overlay-panel" style="background: rgba(10, 15, 25, 0.85); box-shadow: 0 4px 15px rgba(0,0,0,0.5); padding: 15px; border-radius: 8px; font-family: monospace; font-size: 13px; width: 320px; border: 1px solid #334; transition: background 0.4s, border-color 0.4s;">
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                    <h3 style="margin: 0; color: #4af; text-transform: uppercase; transition: color 0.4s;" id="panel-title">MQ Topology Stream</h3>
                    <button id="theme-btn" title="Switch Theme" style="background: rgba(255,255,255,0.08); border: 1px solid #334; color: #ccc; border-radius: 20px; padding: 4px 12px; font-size: 12px; cursor: pointer; transition: all 0.3s; font-family: monospace;">🌙 Night</button>
                </div>
                <div id="status-time" style="color: #aaa; margin-bottom: 5px;">Last update: -</div>
                <div id="camera-zoom" style="color: #aaa; margin-bottom: 15px;">Zoom: -</div>
                
                <div style="background: rgba(0,0,0,0.4); padding: 10px; border-radius: 4px; margin-bottom: 15px;" id="legend-box">
                    <div style="color: #4af; font-weight: bold; margin-bottom: 5px;" id="legend-title">LEGEND</div>
                    <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 4px; color: #ddd;">
                        <div>City: <span style="color:#aaa;">Cluster</span></div>
                        <div>District: <span style="color:#aaa;">Queue Mgr</span></div>
                        <div>Building: <span style="color:#aaa;">Queue</span></div>
                        <div>Height: <span style="color:#aaa;">Capacity</span></div>
                        <div>Glow: <span style="color:#aaa;">Depth</span></div>
                    </div>
                    <div style="margin-top: 8px; font-size: 11px;">
                        Color by Age: 
                        <span style="color: #4af;">&lt;5m</span> | 
                        <span style="color: #fa0;">5m-30m</span> | 
                        <span style="color: #f44;">&gt;30m</span>
                    </div>
                    <div style="margin-top: 8px; font-size: 11px;">
                        Channels: 
                        <span style="color: #4af;">RUNNING</span> | 
                        <span style="color: #fa0;">WARNING</span> | 
                        <span style="color: #f44;">ERROR</span>
                    </div>
                </div>

                <div style="border-top: 1px solid #334; margin: 10px 0;" id="divider"></div>
                <div id="selected-info" style="color: #fff; min-height: 80px;">
                   Hover or click an entity to view telemetry.
                </div>
            </div>
        `;
    }

    public applyTheme(theme: SceneTheme): void {
        const panel = document.getElementById("overlay-panel");
        const title = document.getElementById("panel-title");
        const btn   = document.getElementById("theme-btn");
        const legendTitle = document.getElementById("legend-title");
        const divider = document.getElementById("divider");

        if (panel)  panel.style.background    = theme.uiBackground;
        if (panel)  panel.style.borderColor   = theme.uiAccent + "55";
        if (title)  title.style.color         = theme.uiAccent;
        if (btn)    btn.innerText             = theme.label;
        if (btn)    btn.style.borderColor     = theme.uiAccent + "88";
        if (btn)    btn.style.color           = theme.uiAccent;
        if (legendTitle) legendTitle.style.color = theme.uiAccent;
        if (divider) divider.style.borderTopColor = theme.uiAccent + "44";
    }

    public updateTimestamp(timeStr: string): void {
        const el = document.getElementById("status-time");
        if (el) el.innerText = `Last update: ${timeStr}`;
    }

    public updateZoom(radius: number): void {
        const el = document.getElementById("camera-zoom");
        if (el) el.innerText = `Zoom radius: ${radius.toFixed(0)}`;
    }

    public showEntityInfo(html: string): void {
        const el = document.getElementById("selected-info");
        if (el) el.innerHTML = html;
    }
}
