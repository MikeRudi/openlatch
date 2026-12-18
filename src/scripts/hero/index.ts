import { heroMotion, clamp, ease, type Motion } from "./config";
import {
  createAgent,
  keepApart,
  advance,
  allow,
  decide,
  random,
  pick,
  type Actor,
  type Field,
} from "./simulation";
import {
  part,
  agentView,
  placeAgent,
  placeLabel,
  inspect,
  type Box,
} from "./labels";
import { createEffects } from "./effects";

const playedIntros = new WeakSet<HTMLElement>();

export function initHero(root: HTMLElement, designing: boolean) {
  const motion: Motion = {
    ...heroMotion,
    ...JSON.parse(root.dataset.heroAgents || "{}"),
  };
  const scene = part(root, "scene");
  const stats = part(root, "stats");
  const total = part(root, "total");
  const pause = part<HTMLButtonElement>(root, "pause");
  const copy = root.closest("section")?.querySelector("[data-hero-copy]");
  const effects = createEffects(
    part<HTMLCanvasElement>(scene, "trails"),
    motion,
  );
  const views = Array.from(
    scene.querySelectorAll<HTMLElement>("[data-agent]"),
    agentView,
  );
  const info = part(root, "info");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const events = new AbortController();
  const options = { signal: events.signal };
  const format = new Intl.NumberFormat("en-US");
  let field: Field;
  let actors: Actor[] = [];
  let selected = -1;
  let keyboardIndex = 0;
  let concurrent = motion.maxDecisions;
  const skipIntro = staticMode() || playedIntros.has(root);
  if (!skipIntro) playedIntros.add(root);
  let elapsed = skipIntro
    ? motion.startDelay +
      motion.scanDuration +
      motion.revealDuration +
      motion.entryDuration
    : 0;
  let nextDecision = motion.firstDecision;
  let lastCount = -1;
  let paused = false;
  let visible = false;
  let frame = 0;
  let lastTime = 0;

  function staticMode() {
    return (
      reduce.matches ||
      (designing && !root.hasAttribute("data-animate-in-designer")) ||
      motion.speed <= 0
    );
  }

  function select(index: number) {
    if (index === selected || index >= actors.length) return;
    if (selected >= 0) {
      views[selected].element.removeAttribute("data-selected");
      views[selected].button.removeAttribute("aria-describedby");
    }
    selected = index;
    info.hidden = true;
    if (selected >= 0) {
      const view = views[selected];
      view.element.setAttribute("data-selected", "");
      view.button.setAttribute("aria-describedby", info.id);
      inspect(info, actors[selected], view, motion, field);
    }
    if (!frame && actors.length) paint();
  }

  function paint() {
    if (elapsed < motion.dotFadeIn && !staticMode()) {
      const opacity = ease(motion.dotEaseIn, elapsed / motion.dotFadeIn);
      scene.style.setProperty("--_dot-opacity", String(opacity));
    } else if (scene.style.getPropertyValue("--_dot-opacity")) {
      scene.style.removeProperty("--_dot-opacity");
    }
    const occupied: Box[] = [];
    // Keep labels clear of other logos that are being identified or inspected.
    actors.forEach(({ phase, position, decision }, i) => {
      if (phase !== "found" && !decision && i !== selected) return;
      occupied.push({
        x: position.x - 10,
        y: position.y - 8,
        width: 20,
        height: 16,
      });
    });
    actors.forEach((actor, i) => {
      placeAgent(views[i], actor, motion);
      if (
        i === keyboardIndex &&
        actor.phase === "idle" &&
        views[i].button.tabIndex !== 0
      )
        views[i].button.tabIndex = 0;
      placeLabel(views[i], actor, field, motion, occupied, i === selected);
    });
  }

  function schedule() {
    if (elapsed < nextDecision) return;
    const busy = actors.filter((a) => a.decision);
    const free = actors.filter(
      (a, i) => a.phase === "idle" && !a.decision && i !== selected,
    );
    if (busy.length < concurrent && free.length) {
      const spaced = free.filter((a) =>
        busy.every(
          (b) =>
            Math.hypot(
              a.position.x - b.position.x,
              a.position.y - b.position.y,
            ) > 120,
        ),
      );
      decide(pick(spaced.length ? spaced : free), field, motion);
    }
    nextDecision =
      elapsed +
      random(
        motion.intervalMin,
        Math.max(motion.intervalMin, motion.intervalMax),
      );
  }

  function tick(now: number) {
    const dt = lastTime
      ? Math.min((now - lastTime) / 1000, 0.05) * motion.speed
      : 0;
    lastTime = now;
    elapsed += dt;
    actors.forEach((a, i) => {
      if (i !== selected) advance(a, field, motion, dt);
    });
    keepApart(actors, field, selected, dt);
    schedule();
    effects.paint(actors, field, true);
    paint();
    if (elapsed - lastCount >= motion.counterRefresh) {
      total.textContent = format.format(
        Math.round(
          Math.max(0, elapsed - motion.counterDelay) * motion.actionsPerSecond,
        ),
      );
      lastCount = elapsed;
    }
    frame = requestAnimationFrame(tick);
  }

  function playback() {
    cancelAnimationFrame(frame);
    lastTime = 0;
    frame = 0;
    if (
      actors.length &&
      visible &&
      !paused &&
      !document.hidden &&
      !staticMode()
    )
      frame = requestAnimationFrame(tick);
    if (!frame && actors.length) effects.paint(actors, field, false);
    info.toggleAttribute("data-playing", Boolean(frame));
  }

  function layout() {
    const width = scene.clientWidth;
    const height = scene.clientHeight;
    if (!width || !height) return;
    select(-1);
    const range = document.createRange();
    const copyWidth = Math.max(
      0,
      ...Array.from(copy?.querySelectorAll("h1,p,a") ?? [], (el) => {
        range.selectNodeContents(el);
        return range.getBoundingClientRect().width;
      }),
    );
    const lane = Math.max(0, (width - copyWidth) / 2 - 12);
    const boundary =
      height - root.clientHeight + Math.max(48, root.clientHeight * 0.12);
    const bottom = height - stats.offsetHeight - 18;
    field = {
      width,
      height,
      boundary,
      bottom,
      lane,
      top: Math.min(bottom - 40, boundary + 42),
    };
    const density = getComputedStyle(root)
      .getPropertyValue("--_density")
      .trim();
    const phone = density === "phone";
    const tablet = density === "tablet";
    const count = clamp(
      phone
        ? motion.mobileCount
        : tablet
          ? motion.tabletCount
          : motion.agentCount,
      1,
      views.length,
    );
    concurrent = Math.min(
      motion.maxDecisions,
      phone
        ? motion.mobileDecisions
        : tablet
          ? motion.tabletDecisions
          : motion.maxDecisions,
    );
    const still = staticMode();
    pause.hidden = still;
    effects.resize(field);
    scene.style.setProperty("--note-width", Math.max(1, width - 8) + "px");
    actors = [];
    keyboardIndex = 0;
    views.forEach((view, i) => {
      view.element.hidden = i >= count;
      view.button.tabIndex = -1;
      view.label = "";
      view.note.hidden = true;
      view.element.removeAttribute("data-active");
      if (i < count)
        actors.push(createAgent(i, count, field, motion, still || elapsed > 0));
    });
    if (still) {
      const samples = [
        { actor: actors[1] ?? actors[0], kind: "block" },
        { actor: actors[6], kind: "allow" },
        { actor: actors[23], kind: "ask" },
      ];
      samples.slice(0, concurrent).forEach(({ actor, kind }) => {
        if (!actor) return;
        const sample = actor.agent.examples.findLast(
          (event) => event.kind === kind,
        );
        decide(actor, field, motion, sample ?? allow("mcp jira.create_issue"));
        advance(actor, field, motion, actor.decision!.duration * 0.45);
      });
      total.textContent = "1,174";
    }
    paint();
    scene.setAttribute("data-ready", "");
    playback();
  }

  function restoreHero(event: PageTransitionEvent) {
    if (!event.persisted) return;
    elapsed = 0;
    nextDecision = motion.firstDecision;
    lastCount = -1;
    total.textContent = "0";
    paused = false;
    pause.removeAttribute("data-paused");
    pause.setAttribute("aria-label", "Pause animation");
    layout();
  }

  function focusAgent(index: number) {
    keyboardIndex = index;
    views.forEach((view, i) => (view.button.tabIndex = i === index ? 0 : -1));
    views[index].button.focus({ preventScroll: true });
    select(index);
  }

  info.id = "home-agent-detail";
  views.forEach(({ button }, i) => {
    button.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerType === "mouse" && !button.disabled) select(i);
      },
      options,
    );
    button.addEventListener(
      "pointerleave",
      (event) => {
        if (event.pointerType === "mouse" && i === selected) select(-1);
      },
      options,
    );
    button.addEventListener(
      "focus",
      () => {
        if (button.matches(":focus-visible")) select(i);
      },
      options,
    );
    button.addEventListener(
      "blur",
      () => {
        if (i === selected) select(-1);
      },
      options,
    );
    button.addEventListener(
      "click",
      (event) => {
        if (event.detail === 0 || matchMedia("(hover:none)").matches)
          select(i === selected ? -1 : i);
        else select(i);
      },
      options,
    );
    button.addEventListener(
      "keydown",
      (event) => {
        const next = ["ArrowRight", "ArrowDown"].includes(event.key);
        if (!next && !["ArrowLeft", "ArrowUp"].includes(event.key)) return;
        event.preventDefault();
        const ready = actors
          .map((actor, j) => (actor.phase === "idle" ? j : -1))
          .filter((j) => j >= 0);
        if (ready.length)
          focusAgent(
            ready[
              (ready.indexOf(i) + (next ? 1 : -1) + ready.length) % ready.length
            ],
          );
      },
      options,
    );
  });
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (
        selected >= 0 &&
        !views[selected].button.contains(event.target as Node)
      )
        select(-1);
    },
    options,
  );
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") select(-1);
    },
    options,
  );
  pause.addEventListener(
    "click",
    () => {
      paused = !paused;
      pause.toggleAttribute("data-paused", paused);
      pause.setAttribute(
        "aria-label",
        paused ? "Resume animation" : "Pause animation",
      );
      playback();
    },
    options,
  );

  scene.setAttribute("data-mounted", "");
  const resize = new ResizeObserver(layout);
  resize.observe(scene);
  resize.observe(root);
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    playback();
  });
  visibility.observe(root);
  reduce.addEventListener("change", layout, options);
  document.addEventListener("visibilitychange", playback, options);
  window.addEventListener(
    "pagehide",
    (event) => {
      if (event.persisted) scene.removeAttribute("data-ready");
    },
    options,
  );
  window.addEventListener("pageshow", restoreHero, options);

  return () => {
    events.abort();
    resize.disconnect();
    visibility.disconnect();
    cancelAnimationFrame(frame);
    select(-1);
    scene.removeAttribute("data-ready");
    info.removeAttribute("data-playing");
    pause.removeAttribute("data-paused");
    pause.setAttribute("aria-label", "Pause animation");
    total.textContent = "0";
  };
}
