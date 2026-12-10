import type { ArenaMotion } from "../arena-motion";

export type CastTint = "--accent-tactical" | "--accent-hard" | "--accent-soft";
type Tint = CastTint | "--accent-xray" | "--primary";
type Kind = "cast" | "xray" | "stamp" | "holo" | "file" | "clip" | "swing" | "twist" | "loadout";
type Region = { x: number; y: number; w: number; h: number };
type Particle = { vx: number; vy: number; angle: number; size: number };

interface Effect {
  kind: Kind;
  start: number;
  duration: number;
  region: Region;
  color: string;
  paperColors: string[];
  particles: Particle[];
  sticker?: { text: string; paper: string; ink: string; border: string; width: number };
}

const effects = {
  cast: { ms: 610, chips: 17, tint: "--accent-tactical" },
  xray: { ms: 660, chips: 14, tint: "--accent-xray" },
  stamp: { ms: 920, chips: 28, tint: "--primary" },
  holo: { ms: 390, chips: 8, tint: "--accent-xray" },
  file: { ms: 650, chips: 12, tint: "--accent-hard" },
  clip: { ms: 560, chips: 8, tint: "--primary" },
  swing: { ms: 710, chips: 12, tint: "--accent-soft" },
  twist: { ms: 780, chips: 15, tint: "--primary" },
  loadout: { ms: 800, chips: 10, tint: "--accent-tactical" },
} as const;

const stickerFont = '900 17px "Be Vietnam Pro", sans-serif';

function makeParticle(): Particle {
  const angle = Math.random() * 2 * Math.PI;
  const speed = 30 + Math.random() * 105;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle, size: 3 + Math.random() * 5 };
}

export class FxCanvasEngine {
  private readonly context: CanvasRenderingContext2D | null;
  private readonly resizeObserver: ResizeObserver;
  private motion: ArenaMotion = "gentle";
  private active: Effect[] = [];
  private frame: number | null = null;
  private width = 0;
  private height = 0;
  private dpr = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.context = canvas.getContext("2d");
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();
  }

  cast(origin: DOMRectReadOnly, tint: CastTint, label: string) { this.trigger("cast", origin, { tint, label }); }
  xray(target: DOMRectReadOnly | undefined, label: string) { this.trigger("xray", target, { label }); }
  stamp(target: DOMRectReadOnly, won: boolean, label: string) {
    this.trigger("stamp", target, { tint: won ? "--accent-soft" : "--accent-hard", label, confetti: won });
  }
  holo(target?: DOMRectReadOnly) { this.trigger("holo", target); }
  file(target: DOMRectReadOnly | undefined, label: string) { this.trigger("file", target, { label }); }
  clip(target: DOMRectReadOnly, label: string) { this.trigger("clip", target, { label }); }
  twist(target: DOMRectReadOnly | undefined, label: string) { this.trigger("twist", target, { label }); }
  loadout(target: DOMRectReadOnly | undefined, label: string) { this.trigger("loadout", target, { label }); }
  swing(target: DOMRectReadOnly | undefined, positive: boolean, label: string) {
    this.trigger("swing", target, { tint: positive ? "--accent-soft" : "--accent-hard", label });
  }

  setMotion(motion: ArenaMotion) {
    if (this.motion === motion) return;
    this.motion = motion;
    this.clear();
  }

  dispose() {
    this.resizeObserver.disconnect();
    this.clear();
  }

  private clear() {
    if (this.frame !== null) cancelAnimationFrame(this.frame);
    this.frame = null;
    this.active = [];
    this.context?.clearRect(0, 0, this.width, this.height);
  }

  private resize() {
    const { width, height } = this.canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2, 2560 / Math.max(width, height, 1));
    const backingWidth = Math.round(width * dpr);
    const backingHeight = Math.round(height * dpr);
    this.width = width;
    this.height = height;
    if (this.canvas.width === backingWidth && this.canvas.height === backingHeight && this.dpr === dpr) return;
    this.dpr = dpr;
    this.canvas.width = backingWidth;
    this.canvas.height = backingHeight;
    this.context?.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private trigger(kind: Kind, target?: DOMRectReadOnly, options?: { tint?: Tint; label?: string; confetti?: boolean }) {
    const ctx = this.context;
    if (!ctx || (this.motion === "reduced" && !options?.label)) return;
    this.resize();
    const canvas = this.canvas.getBoundingClientRect();
    const box = target ?? canvas;
    const recipe = effects[kind];
    const styles = getComputedStyle(this.canvas);
    const read = (token: string) => styles.getPropertyValue(token).trim();
    const color = read(options?.tint ?? recipe.tint);
    if (!color) return;
    const label = options?.label;
    ctx.font = stickerFont;
    if (this.active.length >= 8) this.active.shift();
    this.active.push({
      kind, start: performance.now(), duration: recipe.ms, color,
      paperColors: options?.confetti ? [color, read("--primary"), read("--accent-tactical"), read("--card")] : [color],
      region: { x: box.left - canvas.left, y: box.top - canvas.top, w: box.width, h: box.height },
      particles: Array.from({ length: Math.round(recipe.chips * this.motionScale()) }, makeParticle),
      sticker: label ? { text: label, paper: read("--card"), ink: read("--foreground"), border: read("--border-brutal"), width: ctx.measureText(label).width + 24 } : undefined,
    });
    if (this.frame === null) this.frame = requestAnimationFrame(this.draw);
  }

  private draw = (now: number) => {
    this.frame = null;
    const ctx = this.context;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width, this.height);
    this.active = this.active.filter((effect) => now < effect.start + effect.duration);
    for (const effect of this.active) this.paint(ctx, effect, Math.max(0, (now - effect.start) / effect.duration));
    if (this.active.length) this.frame = requestAnimationFrame(this.draw);
  };

  private motionScale() {
    return this.motion === "full" ? 1 : this.motion === "gentle" ? 0.42 : 0;
  }

  private paint(ctx: CanvasRenderingContext2D, effect: Effect, progress: number) {
    const { x, y, w, h } = effect.region;
    const strength = this.motionScale();
    const originX = x + w / 2;
    const centerY = y + h / 2;
    if (strength > 0) this.paintBurst(ctx, effect, progress, strength, originX, centerY);
    if (effect.sticker) this.paintSticker(ctx, effect, effect.sticker, progress, originX, centerY + (effect.kind === "loadout" ? 28 : 0));
  }

  private paintBurst(ctx: CanvasRenderingContext2D, effect: Effect, progress: number, strength: number, originX: number, centerY: number) {
    const { x, y, w, h } = effect.region;
    const scan = effect.kind === "xray" || effect.kind === "holo";
    const centerX = scan ? x + w * Math.min(1, progress * (effect.kind === "xray" ? 2.2 : 1)) : originX;
    ctx.save();
    ctx.strokeStyle = effect.color;
    ctx.fillStyle = effect.color;
    ctx.globalAlpha = 1 - progress;
    ctx.lineWidth = 3;
    if (scan) {
      ctx.beginPath();
      ctx.rect(x, y, w, h);
      ctx.clip();
      this.sweep(ctx, effect.kind, centerX, y, h);
    } else if (effect.kind === "file" || effect.kind === "clip") {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-0.10);
      const spread = 1 + progress * 0.18;
      ctx.scale(spread, spread);
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
      ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
      ctx.restore();
    } else if (effect.kind === "stamp" || effect.kind === "swing" || effect.kind === "twist") {
      this.speedlines(ctx, centerX, centerY, progress, strength);
    } else if (effect.kind === "loadout") {
      this.passiveShine(ctx, centerX, centerY, progress, strength);
    } else {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 8 + 95 * progress, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const [index, chip] of effect.particles.entries()) {
      ctx.save();
      const document = effect.kind === "stamp";
      const gravity = document ? 180 * progress ** 2 : 0;
      const scattering = progress * strength * (document ? 2 : 1);
      ctx.translate(centerX + chip.vx * scattering, centerY + chip.vy * scattering + gravity * strength);
      ctx.rotate(chip.angle + 3 * progress);
      ctx.fillStyle = effect.paperColors[index % effect.paperColors.length] ?? effect.color;
      ctx.fillRect(0, 0, document ? chip.size + 4 : chip.size, document ? chip.size * 1.9 : chip.size * 0.7);
      if (document) {
        ctx.lineWidth = 1;
        ctx.strokeStyle = effect.sticker?.border ?? effect.color;
        ctx.strokeRect(0, 0, chip.size + 4, chip.size * 1.9);
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fillRect(2, 3, chip.size, 1);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  private passiveShine(ctx: CanvasRenderingContext2D, x: number, y: number, p: number, strength: number) {
    const spread = 24 + 74 * p * strength;
    ctx.beginPath();
    ctx.moveTo(x, y - spread / 2);
    ctx.lineTo(x + spread, y);
    ctx.lineTo(x, y + spread / 2);
    ctx.lineTo(x - spread, y);
    ctx.closePath();
    ctx.stroke();
  }

  private speedlines(ctx: CanvasRenderingContext2D, x: number, y: number, p: number, strength: number) {
    const start = 52 + 65 * p * strength;
    const end = start + 35 + 66 * (1 - p) * strength;
    ctx.beginPath();
    for (let i = 0; i < (strength === 1 ? 14 : 6); i++) {
      const angle = i * 2.4;
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      ctx.moveTo(x + start * dx, y + start * dy);
      ctx.lineTo(x + end * dx - 3 * dy, y + end * dy + 3 * dx);
      ctx.lineTo(x + (end - 5) * dx + 3 * dy, y + (end - 5) * dy - 3 * dx);
      ctx.closePath();
    }
    ctx.fill();
  }

  private paintSticker(ctx: CanvasRenderingContext2D, effect: Effect, sticker: NonNullable<Effect["sticker"]>, p: number, x: number, y: number) {
    const strength = this.motionScale();
    const width = Math.min(sticker.width, this.width - 28);
    if (width <= 24) return;
    const inset = width / 2 + 12;
    const hop = (Math.abs(Math.sin(p * Math.PI * 2)) * (1 - p) * 16 + p * 18) * strength;
    ctx.save();
    ctx.translate(Math.max(inset, Math.min(this.width - inset, x)), Math.max(28, Math.min(this.height - 28, y - 17 - hop)));
    ctx.rotate(-0.12 * strength);
    ctx.globalAlpha = Math.min(1, (1 - p) * 3.8);
    ctx.fillStyle = effect.color;
    ctx.fillRect(-width / 2 + 4, -12, width, 32);
    ctx.fillStyle = sticker.paper;
    ctx.fillRect(-width / 2, -16, width, 32);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = sticker.border;
    ctx.strokeRect(-width / 2, -16, width, 32);
    ctx.font = stickerFont;
    ctx.fillStyle = sticker.ink;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(sticker.text, 0, 1, width - 14);
    ctx.restore();
  }

  private sweep(ctx: CanvasRenderingContext2D, kind: Kind, x: number, top: number, height: number) {
    const offset = kind === "holo" ? 38 : 0;
    ctx.beginPath();
    ctx.moveTo(x + offset, top);
    ctx.lineTo(x - offset, top + height);
    ctx.stroke();
    ctx.globalAlpha *= 0.25;
    ctx.lineWidth = 16;
    ctx.stroke();
    ctx.globalAlpha *= 3;
  }
}
