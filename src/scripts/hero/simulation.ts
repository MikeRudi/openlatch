import { agents, allowedCommands, type Example } from "./agents";
import { clamp, ease, type Motion } from "./config";

export type Point = { x: number; y: number };
export type Field = {
  width: number;
  height: number;
  top: number;
  bottom: number;
  boundary: number;
  lane: number;
};

type Decision = Example & {
  elapsed: number;
  duration: number;
  from: Point;
  to: Point;
  edge?: "left" | "right" | "top";
};

export const random = (from: number, to: number) =>
  from + Math.random() * (to - from);
export const pick = <T>(items: T[]) =>
  items[Math.floor(Math.random() * items.length)];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function createAgent(
  i: number,
  count: number,
  field: Field,
  motion: Motion,
  still: boolean,
) {
  const { width, top, bottom, lane } = field;
  const columns = Math.min(
    count,
    Math.ceil(Math.sqrt((count * width) / ((bottom - top) * 2))),
  );
  const rows = Math.ceil(count / columns);
  const row = Math.floor(i / columns);
  const rowSize = Math.min(columns, count - columns * row);
  // Fill each row from both sides so no logo has to race across the whole hero.
  const left = i % 2 === 0;
  const column = Math.floor((i % columns) / 2);
  const inset = (column + random(0.18, 0.82)) / rowSize;
  const target = {
    x: mix(16, width - 16, left ? inset : 1 - inset),
    y: mix(top, bottom, (row + random(0.12, 0.88)) / rows),
  };
  const offset = random(
    16,
    lane > 215 ? clamp(lane - 258, 32, 112) : Math.max(24, lane * 0.45),
  );
  const sideCount = Math.ceil(count / 2);
  const rowOrder = (Math.floor(i / 2) * 0.382 + (left ? 0 : 0.47)) % 1;
  const origin = {
    x: left ? offset : width - offset,
    y:
      lane > 60
        ? mix(24, field.boundary - 35, rowOrder)
        : mix(
            field.boundary - 12,
            bottom - 24,
            (Math.floor(i / 2) + 0.5) / sideCount,
          ),
  };
  const distance = Math.hypot(target.x - origin.x, target.y - origin.y);
  const flight =
    motion.entryDuration * clamp(Math.sqrt(distance / 540), 0.55, 1);
  const direction = random(0, Math.PI * 2);
  const velocity = random(0.5, 1) * motion.driftSpeed;
  return {
    agent: agents[i % agents.length],
    position: { ...(still ? target : origin) },
    origin,
    apex: Math.max(16, origin.y - motion.popLift),
    target,
    velocity: {
      x: Math.cos(direction) * velocity,
      y: Math.sin(direction) * velocity,
    },
    delay:
      motion.startDelay + (motion.scanDuration * i) / Math.max(1, count - 1),
    flight,
    phase: still ? "idle" : "shadow",
    phaseTime: 0,
    time: 0,
    decision: null as Decision | null,
    previous: null as Decision | null,
    trail: [] as (Point & { time: number })[],
    endedAt: 0,
  };
}
export type Actor = ReturnType<typeof createAgent>;

export function allow(command: string): Example {
  return {
    kind: "allow",
    command,
    category: "Normal work",
    policy: "Within all policies",
  };
}

function example(actor: Actor, motion: Motion): Example {
  const events = actor.agent.examples;
  if (events.length && Math.random() < motion.exceptionChance)
    return pick(events);
  return allow(pick(allowedCommands));
}

export function decide(
  actor: Actor,
  field: Field,
  motion: Motion,
  event = example(actor, motion),
) {
  const { x, y } = actor.position;
  const decision: Decision = {
    ...event,
    elapsed: 0,
    duration: Math.max(0.1, motion[`${event.kind}Duration`]),
    from: { x, y },
    to: { x, y },
  };
  if (event.kind === "block") {
    const side = Math.min(x, field.width - x);
    if (y - field.boundary <= side) {
      decision.edge = "top";
      decision.to.y = field.boundary + 14;
    } else {
      decision.edge = x < field.width / 2 ? "left" : "right";
      decision.to.x = decision.edge === "left" ? 14 : field.width - 14;
    }
  }
  if (event.kind === "optimize") {
    const angle = random(0, 2 * Math.PI);
    decision.to.x = clamp(
      x + Math.cos(angle) * Math.min(280, field.width * 0.6),
      16,
      field.width - 16,
    );
    decision.to.y = clamp(y + Math.sin(angle) * 140, field.top, field.bottom);
  }
  actor.trail.length = 0;
  actor.decision = decision;
}

function drift(actor: Actor, field: Field, dt: number) {
  const { position, velocity } = actor;
  position.x += dt * velocity.x;
  position.y += dt * velocity.y;
  if (position.x < 16 || position.x > field.width - 16) velocity.x *= -1;
  if (position.y < field.top || position.y > field.bottom) velocity.y *= -1;
  position.x = clamp(position.x, 16, field.width - 16);
  position.y = clamp(position.y, field.top, field.bottom);
}

function enter(actor: Actor, field: Field, motion: Motion) {
  const { position, origin, apex, target } = actor;
  const elapsed = actor.time - actor.delay;
  if (elapsed < 0) {
    position.x = origin.x + Math.sin(elapsed * 2) * 5;
    position.y = origin.y + Math.sin(elapsed * 1.5) * 5;
    return;
  }
  if (elapsed < motion.revealDuration) {
    actor.phase = "found";
    actor.phaseTime = elapsed;
    position.x = origin.x;
    position.y = mix(
      origin.y,
      apex,
      ease("power1.out", elapsed / motion.revealDuration),
    );
    return;
  }

  // One quadratic curve from the top of the pop to the landing. Taking both
  // coordinates from the same clock keeps velocity continuous through the turn.
  actor.phaseTime = elapsed - motion.revealDuration;
  const t = ease(
    motion.entryEase,
    actor.phaseTime / Math.max(0.1, actor.flight),
  );
  actor.phase = t >= 1 ? "idle" : "enter";
  const bend = Math.min(motion.entryArc, field.bottom - target.y);
  position.x = mix(origin.x, target.x, t * t);
  position.y = mix(apex, target.y, t * (2 - t)) + 2 * (1 - t) * t * bend;
}

export function keepApart(
  actors: Actor[],
  field: Field,
  selected: number,
  dt: number,
) {
  const clearance = 32;
  for (const [i, actor] of actors.entries()) {
    if (i === selected || actor.phase !== "idle" || actor.decision) continue;
    const pos = actor.position;
    for (const other of actors) {
      if (actor === other || other.phase !== "idle") continue;
      const dx = pos.x - other.position.x;
      const dy = pos.y - other.position.y;
      const squared = dx * dx + dy * dy;
      if (squared >= clearance * clearance || !squared) continue;
      const strength =
        (clearance / Math.sqrt(squared) - 1) * Math.min(1, dt * 12);
      pos.x = clamp(pos.x + dx * strength, 16, field.width - 16);
      pos.y = clamp(pos.y + dy * strength, field.top, field.bottom);
    }
  }
}

export function advance(
  actor: Actor,
  field: Field,
  motion: Motion,
  dt: number,
) {
  actor.time += dt;
  if (actor.phase !== "idle") return enter(actor, field, motion);
  const action = actor.decision;
  if (!action) return drift(actor, field, dt);
  action.elapsed += dt;
  const t = clamp(action.elapsed / action.duration);
  const { position, trail } = actor;
  if (action.kind === "allow") drift(actor, field, dt * motion.allowBoost);
  if (action.kind === "ask" && t >= motion.approveAt)
    drift(actor, field, dt * motion.approvedBoost);
  if (action.kind === "block" || action.kind === "optimize") {
    const distance =
      action.kind === "block"
        ? ease(
            motion.blockEase,
            Math.min(
              t / motion.blockArrive,
              (1 - t) / (1 - motion.blockReturn),
            ),
          )
        : ease(
            motion.optimizeEase,
            (t - motion.optimizeAt) / (motion.optimizeEnd - motion.optimizeAt),
          ) * motion.shortcut;
    position.x = mix(action.from.x, action.to.x, distance);
    position.y = mix(action.from.y, action.to.y, distance);
  }
  const last = trail.at(-1);
  if (
    motion.trailLifetime > 0 &&
    (!last || Math.hypot(last.x - position.x, last.y - position.y) > 2)
  ) {
    trail.push({ ...position, time: actor.time });
  }
  if (t >= 1) {
    actor.previous = action;
    actor.decision = null;
    actor.endedAt = actor.time;
  }
}
