import { clamp, ease, type Motion } from "./config";
import { type Actor, type Field } from "./simulation";

export function part<T extends HTMLElement = HTMLElement>(
  parent: HTMLElement,
  name: string,
) {
  return parent.querySelector<T>(`[data-${name}]`)!;
}

export function agentView(element: HTMLElement) {
  return {
    element,
    button: part<HTMLButtonElement>(element, "inspect"),
    note: part(element, "note"),
    command: part(element, "command"),
    verdict: part(element, "verdict"),
    previous: part(element, "previous"),
    label: "",
    width: 0,
    height: 0,
  };
}
export type AgentView = ReturnType<typeof agentView>;
export type Box = { x: number; y: number; width: number; height: number };

function tagOpacity(elapsed: number, duration: number, motion: Motion) {
  // Only shorten the fades if a custom decision is shorter than both combined.
  const scale = Math.min(1, duration / (motion.tagFadeIn + motion.tagFadeOut));
  const fadeIn = motion.tagFadeIn * scale;
  const fadeOut = motion.tagFadeOut * scale;
  if (elapsed < fadeIn) return ease(motion.tagEaseIn, elapsed / fadeIn);
  const remaining = duration - elapsed;
  if (remaining < fadeOut && fadeOut > 0)
    return 1 - ease(motion.tagEaseOut, 1 - remaining / fadeOut);
  return 1;
}

function decisionText(actor: Actor, motion: Motion) {
  const decision = actor.decision || actor.previous;
  if (!decision) return;
  const t = decision.elapsed / decision.duration;
  const approved = decision.kind === "ask" && t >= motion.approveAt;
  const optimized = decision.kind === "optimize" && t >= motion.optimizeAt;
  const kind = approved ? "approved" : decision.kind;
  return {
    command: optimized ? decision.alternative! : decision.command,
    previous: optimized ? decision.command : "",
    kind: kind === "optimize" && !optimized ? "" : kind,
    alpha: tagOpacity(decision.elapsed, decision.duration, motion),
  };
}

function identity(actor: Actor, motion: Motion) {
  return {
    command: actor.agent.name,
    previous: "",
    kind: actor.agent.sanctioned ? "sanctioned" : "shadow",
    alpha: ease(
      motion.labelEase,
      actor.phase === "found"
        ? actor.phaseTime / motion.revealFadeIn
        : 1 - actor.phaseTime / motion.revealFadeOut,
    ),
  };
}

export function placeAgent(view: AgentView, actor: Actor, motion: Motion) {
  const { x, y } = actor.position;
  view.element.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  if (actor.phase === "found") {
    const t = actor.phaseTime / motion.revealDuration;
    const reveal = ease("power1.out", t / 0.6);
    const peak = t < 0.6 ? reveal : ease("sine.inOut", (1 - t) / 0.4);
    const scale = 0.5 + 0.5 * reveal + (motion.popScale - 1) * peak;
    view.button.style.setProperty("--_reveal", String(reveal));
    view.button.style.setProperty("--_pop", String(scale));
  } else if (view.element.dataset.phase === "found") {
    view.button.style.removeProperty("--_reveal");
    view.button.style.removeProperty("--_pop");
  }
  if (view.element.dataset.phase !== actor.phase) {
    view.element.dataset.phase = actor.phase;
    view.button.disabled = actor.phase !== "idle";
  }
}

export function placeLabel(
  view: AgentView,
  actor: Actor,
  field: Field,
  motion: Motion,
  occupied: Box[],
  selected: boolean,
) {
  const reveal =
    field.lane > 215 &&
    (actor.phase === "found" ||
      (actor.phase === "enter" && actor.phaseTime < motion.revealFadeOut));
  const text = reveal
    ? identity(actor, motion)
    : actor.decision && !selected
      ? decisionText(actor, motion)
      : null;
  if (!text || text.alpha <= 0) {
    if (view.label) {
      view.note.hidden = true;
      view.element.removeAttribute("data-active");
      view.label = "";
    }
    return;
  }
  const { x, y } = actor.position;
  const key = text.command + text.kind;
  const { note } = view;
  if (view.label !== key) {
    view.label = key;
    view.command.textContent = text.command;
    view.verdict.textContent = text.kind;
    view.verdict.hidden = !text.kind;
    view.verdict.dataset.kind = text.kind;
    view.previous.textContent = text.previous;
    view.previous.hidden = !text.previous;
    note.classList.toggle("identity", reveal);
    view.element.setAttribute("data-active", "");
    note.hidden = false;
    if (reveal) {
      const inset = Math.min(actor.origin.x, field.width - actor.origin.x);
      note.style.setProperty(
        "--identity-width",
        field.lane - inset - 20 + "px",
      );
    } else {
      view.width = note.offsetWidth;
      view.height = note.offsetHeight;
    }
  }
  if (reveal) {
    // Leave each name beside its launch point as the logo falls away.
    const side = actor.origin.x < field.width / 2 ? "1rem" : "-100% - 1rem";
    const dx = actor.origin.x - x;
    const dy = actor.apex - y;
    note.style.transform = `translate(calc(${side} + ${dx}px), calc(-50% + ${dy}px))`;
    note.style.opacity = String(text.alpha);
    return;
  }
  const { width, height } = view;
  const extra = text.previous ? height + 8 : 0;
  const right = x + 16;
  const left = x - 16 - width;
  const first = right + width <= field.width ? right : left;
  const top = y - height - 12;
  const maxTop = field.bottom + 14 - height;
  const minTop = field.boundary - 36 + extra;
  let box: Box | undefined;
  for (const offset of [0, -height - 6, height + 10, -2 * (height + 6)]) {
    for (const side of [first, first === right ? left : right]) {
      const bx = clamp(side, 0, field.width - width);
      const by = clamp(top + offset, minTop, maxTop);
      if (
        x + 11 > bx &&
        x - 11 < bx + width &&
        y + 11 > by - extra &&
        y - 11 < by + height
      )
        continue;
      if (
        occupied.some(
          (b) =>
            bx < b.x + b.width + 5 &&
            bx + width + 5 > b.x &&
            by - extra < b.y + b.height + 4 &&
            by + height + 4 > b.y,
        )
      )
        continue;
      box = { x: bx, y: by - extra, width, height: height + extra };
      break;
    }
    if (box) break;
  }
  note.style.opacity = box ? String(text.alpha) : "0";
  if (!box) return;
  occupied.push(box);
  note.style.transform = `translate(${box.x - x}px, ${box.y + extra - y}px)`;
}

export function inspect(
  info: HTMLElement,
  actor: Actor,
  view: AgentView,
  motion: Motion,
  field: Field,
) {
  const { agent, position } = actor;
  const action = actor.decision || actor.previous;
  const text = decisionText(actor, motion);
  part<HTMLImageElement>(info, "icon").src =
    view.button.querySelector("img")!.src;
  part(info, "name").textContent = agent.name;
  part(info, "status").textContent = agent.sanctioned
    ? "Sanctioned"
    : "Shadow · Now in its zone";
  info.toggleAttribute("data-waiting", !action);
  part(info, "action").textContent = text?.command ?? "Waiting for a task";
  part(info, "category").textContent = action?.category ?? "Pending";
  part(info, "policy").textContent = action?.policy ?? "Pending";
  const outcome = text?.kind === "approved" ? "allow" : text?.kind;
  info.querySelectorAll<HTMLElement>("[data-outcome]").forEach((badge) => {
    if (badge.dataset.outcome === outcome) badge.dataset.kind = outcome;
    else delete badge.dataset.kind;
  });
  info.hidden = false;
  const w = info.offsetWidth,
    h = info.offsetHeight;
  const side =
    position.x + w + 24 < field.width ? position.x + 24 : position.x - w - 24;
  const above = field.width < w * 2 ? position.y - h - 24 : position.y - h / 2;
  // In short windows the card can extend above the field to clear the controls.
  const maxTop = field.bottom + 12 - h;
  info.style.left = clamp(side, 0, field.width - w) + "px";
  info.style.top =
    clamp(above, Math.min(field.boundary - 40, maxTop), maxTop) + "px";
}
