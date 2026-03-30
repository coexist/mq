import { Vector3 } from "@babylonjs/core";

export interface SearchEntity {
    name: string;
    type: "queue" | "channel";
    position: Vector3;
    meta?: string; // e.g. parent QM name
}

/**
 * SearchCli
 *
 * Floating command-line search widget with live autocomplete.
 * Type a queue or channel name, pick from the dropdown, and the
 * camera will animate to that entity.
 *
 * Usage:
 *   const cli = new SearchCli("ui-layer");
 *   cli.onSelect = (entity) => { ... animate camera ... };
 *   cli.updateIndex(entities);
 */
export class SearchCli {
    private wrapper: HTMLElement;
    private input: HTMLInputElement;
    private dropdown: HTMLElement;
    private entities: SearchEntity[] = [];
    private filtered: SearchEntity[] = [];
    private activeIndex = -1;

    public onSelect?: (entity: SearchEntity) => void;

    constructor(containerId: string) {
        const container = document.getElementById(containerId)!;
        this.wrapper = this.buildDOM();
        container.appendChild(this.wrapper);

        this.input    = this.wrapper.querySelector("#cli-input") as HTMLInputElement;
        this.dropdown = this.wrapper.querySelector("#cli-dropdown") as HTMLElement;

        this.bindEvents();
    }

    // ── Public API ────────────────────────────────────────────────────────────

    public updateIndex(entities: SearchEntity[]): void {
        this.entities = entities;
    }

    // ── DOM ───────────────────────────────────────────────────────────────────

    private buildDOM(): HTMLElement {
        const wrap = document.createElement("div");
        wrap.id = "cli-wrapper";
        wrap.style.cssText = `
            position: absolute;
            bottom: 20px;
            left: 50%;
            transform: translateX(-50%);
            width: 420px;
            pointer-events: auto;
            z-index: 20;
            font-family: monospace;
        `;

        wrap.innerHTML = `
            <div style="position: relative;">
                <div style="display: flex; align-items: center; gap: 8px; 
                            background: rgba(10,15,28,0.92); border: 1px solid #334;
                            border-radius: 8px; padding: 8px 14px;
                            box-shadow: 0 4px 20px rgba(0,0,0,0.6);
                            backdrop-filter: blur(8px);">
                    <span style="color:#4af; font-size:13px; opacity:0.8; user-select:none;">›</span>
                    <input id="cli-input" type="text" autocomplete="off" spellcheck="false"
                        placeholder="Search queue or channel…"
                        style="flex:1; background:transparent; border:none; outline:none;
                               color:#e8f4ff; font-family:monospace; font-size:13px;
                               caret-color:#4af;" />
                    <span id="cli-hint" style="color:#55f; font-size:11px; opacity:0.6; user-select:none;">⌘K</span>
                </div>
                <div id="cli-dropdown" style="
                    display: none;
                    position: absolute;
                    bottom: calc(100% + 6px);
                    left: 0; right: 0;
                    background: rgba(8,12,22,0.97);
                    border: 1px solid #334;
                    border-radius: 8px;
                    overflow: hidden;
                    box-shadow: 0 -4px 20px rgba(0,0,0,0.7);
                    max-height: 280px;
                    overflow-y: auto;
                "></div>
            </div>
        `;
        return wrap;
    }

    // ── Events ────────────────────────────────────────────────────────────────

    private bindEvents(): void {
        // Open on Cmd/Ctrl+K or / from anywhere
        window.addEventListener("keydown", (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "k") {
                e.preventDefault();
                this.input.focus();
                this.input.select();
            }
        });

        this.input.addEventListener("input", () => this.onInput());
        this.input.addEventListener("keydown", (e) => this.onKeyDown(e));
        this.input.addEventListener("blur", () => {
            // Small delay so click on dropdown item fires first
            setTimeout(() => this.closeDropdown(), 150);
        });
        this.input.addEventListener("focus", () => {
            if (this.input.value) this.onInput();
        });

        // Event delegation for dropdown interactions
        this.dropdown.addEventListener("mousedown", (ev) => {
            const target = (ev.target as HTMLElement).closest(".cli-item") as HTMLElement;
            if (target) {
                ev.preventDefault(); // prevent input blur
                const idx = parseInt(target.dataset.index!);
                if (idx >= 0 && idx < this.filtered.length) {
                    this.select(this.filtered[idx]);
                }
            }
        });

        this.dropdown.addEventListener("mousemove", (ev) => {
            const target = (ev.target as HTMLElement).closest(".cli-item") as HTMLElement;
            if (target) {
                const idx = parseInt(target.dataset.index!);
                if (this.activeIndex !== idx) {
                    this.activeIndex = idx;
                    this.renderDropdown();
                }
            }
        });
    }

    private onInput(): void {
        const q = this.input.value.trim().toLowerCase();
        if (!q) { this.closeDropdown(); return; }

        this.filtered = this.entities
            .filter(e => e.name.toLowerCase().includes(q))
            .slice(0, 12);

        this.activeIndex = -1;
        this.renderDropdown();
    }

    private onKeyDown(e: KeyboardEvent): void {
        if (!this.filtered.length) return;

        if (e.key === "ArrowDown") {
            e.preventDefault();
            this.activeIndex = Math.min(this.activeIndex + 1, this.filtered.length - 1);
            this.renderDropdown();
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            this.activeIndex = Math.max(this.activeIndex - 1, -1);
            this.renderDropdown();
        } else if (e.key === "Enter") {
            if (this.activeIndex >= 0) {
                this.select(this.filtered[this.activeIndex]);
            } else if (this.filtered.length === 1) {
                this.select(this.filtered[0]);
            }
        } else if (e.key === "Escape") {
            this.input.blur();
            this.closeDropdown();
        }
    }

    private renderDropdown(): void {
        if (!this.filtered.length) { this.closeDropdown(); return; }

        this.dropdown.style.display = "block";
        this.dropdown.innerHTML = this.filtered.map((e, i) => {
            const isActive = i === this.activeIndex;
            const typeColor = e.type === "queue" ? "#4af" : "#fa0";
            const typeBadge = e.type === "queue" ? "Q" : "CH";
            const bg = isActive ? "rgba(68,170,255,0.15)" : "transparent";
            const metaText = e.meta ? `<span style="color:#555;font-size:10px;"> · ${e.meta}</span>` : "";
            return `
                <div class="cli-item" data-index="${i}"
                     style="display:flex; align-items:center; gap:10px; padding:9px 14px;
                            cursor:pointer; background:${bg}; transition:background 0.1s;
                            border-bottom: 1px solid rgba(255,255,255,0.04);">
                    <span style="background:${typeColor}22; color:${typeColor}; border:1px solid ${typeColor}44;
                                 border-radius:4px; padding:1px 5px; font-size:10px; min-width:22px;
                                 text-align:center;">${typeBadge}</span>
                    <span style="color:#dde; flex:1; font-size:12px;">${this.highlight(e.name)}${metaText}</span>
                </div>
            `;
        }).join("");

        // Scroll active item into view
        if (this.activeIndex >= 0) {
            const active = this.dropdown.children[this.activeIndex] as HTMLElement;
            active?.scrollIntoView({ block: "nearest" });
        }
    }

    private highlight(name: string): string {
        const q = this.input.value.trim();
        if (!q) return name;
        const regex = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi");
        return name.replace(regex, `<span style="color:#4af;font-weight:bold;">$1</span>`);
    }

    private select(entity: SearchEntity): void {
        this.input.value = entity.name;
        this.closeDropdown();
        this.input.blur();
        this.onSelect?.(entity);
    }

    private closeDropdown(): void {
        this.dropdown.style.display = "none";
        this.filtered = [];
        this.activeIndex = -1;
    }
}
