export type CastTint = "--accent-tactical" | "--accent-hard" | "--accent-soft";
type Tint = CastTint | "--accent-xray" | "--primary";
type Kind = "cast" | "xray" | "stamp" | "holo" | "file";
type Region = { x: number; y: number; w: number; h: number };
type Particle = { vx: number; vy: number; angle: number; size: number };

interface Effect {
  kind: Kind;
  start: number;
  duration: number;
  region: Region;
  color: string;
  particles: Particle[];
}

const effects = {
  cast: { ms: 420, chips: 21, tint: "--accent-tactical" },
  xray: { ms: 300, chips: 14, tint: "--accent-xray" },
  stamp: { ms: 480, chips: 32, tint: "--primary" },
  holo: { ms: 390, chips: 8, tint: "--accent-xray" },
  file: { ms: 360, chips: 14, tint: "--accent-hard" },
} as const;

function makeParticle(): Particle {
  const angle = Math.random() * 2 * Math.PI;
  const speed = 30 + Math.random() * 105;
  return { vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, angle, size: 3 + Math.random() * 5 };
}

export class FxCanvasEngine {
  private readonly context: CanvasRenderingContext2D | null;
  private readonly reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  private readonly resizeObserver: ResizeObserver;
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

  cast(origin?: DOMRectReadOnly, tint?: CastTint) { this.trigger("cast", origin, tint); }
  xray(target?: DOMRectReadOnly) { this.trigger("xray", target); }
  stamp(target?: DOMRectReadOnly) { this.trigger("stamp", target); }
  holo(target?: DOMRectReadOnly) { this.trigger("holo", target); }
  file(target?: DOMRectReadOnly) { this.trigger("file", target); }

  dispose() {
    this.resizeObserver.disconnect();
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

  private trigger(kind: Kind, target?: DOMRectReadOnly, tint?: Tint) {
    if (!this.context || this.reducedMotion.matches) return;
    this.resize();
    const canvas = this.canvas.getBoundingClientRect();
    const box = target ?? canvas;
    const recipe = effects[kind];
    const color = getComputedStyle(this.canvas).getPropertyValue(tint ?? recipe.tint).trim();
    if (!color) return;
    if (this.active.length >= 8) this.active.shift();
    this.active.push({
      kind, start: performance.now(), duration: recipe.ms, color,
      region: { x: box.left - canvas.left, y: box.top - canvas.top, w: box.width, h: box.height },
      particles: Array.from({ length: recipe.chips }, makeParticle),
    });
    if (this.frame === null) this.frame = requestAnimationFrame(this.draw);
  }

  private draw = (now: number) => {
    this.frame = null;
    const ctx = this.context;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width, this.height);
    if (this.reducedMotion.matches) this.active = [];
    this.active = this.active.filter((effect) => now < effect.start + effect.duration);
    for (const effect of this.active) this.paint(ctx, effect, Math.max(0, (now - effect.start) / effect.duration));
    if (this.active.length) this.frame = requestAnimationFrame(this.draw);
  };

  private paint(ctx: CanvasRenderingContext2D, effect: Effect, progress: number) {
    const { x, y, w, h } = effect.region;
    const scan = effect.kind === "xray" || effect.kind === "holo";
    const centerX = scan ? x + w * progress : x + w / 2;
    const centerY = y + h / 2;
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
    } else if (effect.kind === "file") {
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(-0.10);
      const spread = 1 + progress * 0.18;
      ctx.scale(spread, spread);
      ctx.strokeRect(-w / 2 + 4, -h / 2 + 4, w - 8, h - 8);
      ctx.strokeRect(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18);
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(centerX, centerY, 8 + 95 * progress, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (const chip of effect.particles) {
      ctx.save();
      const gravity = effect.kind === "stamp" ? 95 * progress ** 2 : 0;
      ctx.translate(centerX + chip.vx * progress, centerY + chip.vy * progress + gravity);
      ctx.rotate(chip.angle + 3 * progress);
      ctx.fillRect(0, 0, chip.size, chip.size * 0.7);
      ctx.restore();
    }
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
