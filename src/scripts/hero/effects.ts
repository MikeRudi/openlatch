import { clamp, type Motion } from "./config";
import { type Actor, type Field, type Point } from "./simulation";

export function createEffects(canvas: HTMLCanvasElement, motion: Motion) {
  const ctx = canvas.getContext("2d")!;
  const styles = getComputedStyle(canvas);
  const color = (token: string) => styles.getPropertyValue(token).trim();
  const white = color("--light-100");
  const colors = {
    allow: color("--_allow"),
    ask: color("--_ask"),
    block: color("--_block"),
    optimize: color("--_optimize"),
  };

  function resize(field: Field) {
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(field.width * ratio);
    canvas.height = Math.round(field.height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.lineCap = "round";
  }

  function line(a: Point, b: Point) {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }

  function ring(point: Point, progress: number, color: string) {
    ctx.strokeStyle = color;
    ctx.globalAlpha = (1 - progress) * 0.9;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(point.x, point.y, 8 + progress * 26, 0, 2 * Math.PI);
    ctx.stroke();
  }

  function trail(actor: Actor) {
    const action = actor.decision || actor.previous;
    const points = actor.trail;
    if (!action || !points.length) return;
    const fade = actor.decision
      ? 1
      : 1 - clamp((actor.time - actor.endedAt) / motion.trailFade);
    while (points.length && actor.time - points[0].time >= motion.trailLifetime)
      points.shift();
    ctx.strokeStyle = colors[action.kind];
    for (let i = 1; i < points.length; i++) {
      const strength = 1 - (actor.time - points[i].time) / motion.trailLifetime;
      ctx.globalAlpha = strength * fade * motion.trailOpacity;
      ctx.lineWidth = 1 + 2.2 * strength;
      line(points[i - 1], points[i]);
    }
  }

  function draw(actor: Actor, field: Field) {
    if (actor.phase === "found") {
      ring(
        actor.position,
        clamp(actor.phaseTime / motion.revealRing),
        colors.block,
      );
    }
    trail(actor);
    const action = actor.decision;
    if (!action) return;
    const t = action.elapsed / action.duration;
    const { from, to } = action;
    if (action.kind === "ask" && t < motion.approveAt) {
      for (let i = 0; i < motion.pulseCount; i++) {
        ring(
          actor.position,
          (action.elapsed / motion.pulsePeriod + i / motion.pulseCount) % 1,
          colors.ask,
        );
      }
    }
    if (
      action.kind === "block" &&
      t > motion.barrierStart &&
      t < motion.barrierEnd
    ) {
      const phase =
        (t - motion.barrierStart) / (motion.barrierEnd - motion.barrierStart);
      ctx.strokeStyle = colors.block;
      ctx.globalAlpha = 1 - Math.abs(2 * phase - 1);
      ctx.lineWidth = 3;
      if (action.edge === "top") {
        line(
          { x: to.x - 60, y: field.boundary },
          { x: to.x + 60, y: field.boundary },
        );
      } else {
        const x = action.edge === "left" ? 2 : field.width - 2;
        line(
          { x, y: Math.max(field.boundary, to.y - 60) },
          { x, y: Math.min(field.bottom + 16, to.y + 60) },
        );
      }
    }
    if (action.kind === "optimize" && t < motion.detourFade) {
      ctx.globalAlpha =
        0.55 *
        clamp(
          (motion.detourFade - t) / (motion.detourFade - motion.optimizeAt),
        );
      ctx.strokeStyle = white;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.quadraticCurveTo(
        (from.x + to.x + to.y - from.y) / 2,
        clamp(
          (from.y + to.y - to.x + from.x) / 2,
          field.boundary,
          field.bottom,
        ),
        to.x,
        to.y,
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  return {
    resize,
    paint(actors: Actor[], field: Field, playing: boolean) {
      ctx.clearRect(0, 0, field.width, field.height);
      for (const actor of actors) {
        if (!playing) {
          const action = actor.decision ?? actor.previous;
          if (actor.phase === "found" || action?.kind === "block") continue;
        }
        draw(actor, field);
      }
    },
  };
}
