// Durations in milliseconds. The sticky track also works with the scrollbar.
const storyMotion = {
  stepHeight: 60, // svh per step
  arrival: 400,
  wheelRest: 160,
  swipeDistance: 28,
  distance: "var(--space-8)",
  exit: 310,
  enterDelay: 255,
  enter: 510,
  highlight: 700,
  buttonFade: 170,
  recenter: 530,
  detailsDelay: 90,
  detailsFade: 360,
  exitEase: "cubic-bezier(.33, 0, .67, .33)",
  enterEase: "cubic-bezier(.22, 1, .36, 1)",
  highlightEase: "cubic-bezier(.45, 0, .55, 1)",
  recenterEase: "cubic-bezier(.32, 0, .18, 1)",
};

function initReadMore(panel, signal) {
  const button = panel.querySelector("[data-step-more]");
  const details = panel.querySelector("[data-step-details]");
  if (!button || !details) return;
  const copy = panel.querySelector("[data-step-copy]");
  const motion = storyMotion;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let fade;
  let resize;
  let showDetails;

  function collapse() {
    if (fade) {
      fade.onfinish = null;
      fade.cancel();
      fade = undefined;
    }
    resize?.cancel();
    showDetails?.cancel();
    panel.setAttribute("data-collapsed", "");
    button.setAttribute("aria-expanded", "false");
  }

  function expand() {
    const focused = document.activeElement === button;
    const start = copy.offsetHeight;
    panel.removeAttribute("data-collapsed");
    button.setAttribute("aria-expanded", "true");
    if (focused) details.focus({ preventScroll: true });
    if (reduced.matches) return;

    // The grid centers the copy at every frame as its height changes.
    resize = copy.animate(
      {
        height: [`${start}px`, `${copy.offsetHeight}px`],
        overflow: ["clip", "clip"],
      },
      { duration: motion.recenter, easing: motion.recenterEase },
    );
    showDetails = details.animate(
      { opacity: [0, 1] },
      {
        delay: motion.detailsDelay,
        duration: motion.detailsFade,
        easing: motion.enterEase,
        fill: "backwards",
      },
    );
  }

  function reveal() {
    if (fade || !panel.hasAttribute("data-collapsed")) return;
    if (reduced.matches) return expand();
    fade = button.animate(
      { opacity: [1, 0] },
      {
        duration: motion.buttonFade,
        easing: motion.exitEase,
        fill: "forwards",
      },
    );
    fade.onfinish = expand;
  }

  collapse();
  button.addEventListener("click", reveal, { signal });
  signal.addEventListener("abort", () => {
    collapse();
    panel.removeAttribute("data-collapsed");
    button.removeAttribute("aria-expanded");
  });
  return collapse;
}

export function initProductStory(section, lenis) {
  const motion = storyMotion;
  const stage = section.querySelector(".container");
  const panels = [...section.querySelectorAll("[data-product-step]")];
  const last = panels.length - 1;
  if (!stage || last < 1) return;

  const media = matchMedia("(prefers-reduced-motion: no-preference)");
  const mobile = matchMedia("(width < 48rem)");
  const events = new AbortController();
  const options = { signal: events.signal };
  let enabled = false;
  let bleed = 0;
  let active = -1;
  let busyUntil = 0;
  let lastWheel = -Infinity;
  let lastDirection = 0;
  let swipe = 0;
  let swipeUsed = false;
  let animations = [];

  function bounds() {
    const rect = section.getBoundingClientRect();
    // The stage sticks inside the padding, with both rounded ends offscreen.
    const start = Math.round(scrollY + rect.top + bleed);
    const end = Math.round(scrollY + rect.bottom - bleed - stage.offsetHeight);
    const y = Math.round(scrollY);
    return {
      start,
      end,
      step: (end - start) / last,
      before: y < start,
      after: y > end,
    };
  }

  function animate(panel, entering, direction) {
    const art = panel.querySelector("[data-step-art]");
    const copy = panel.querySelector("[data-step-copy]");
    const offset = `translateY(calc(${motion.distance} * ${direction * (entering ? 1 : -1)}))`;
    const opacity = entering ? [0, 1] : [1, 0];
    animations.push(
      art.animate(
        { opacity },
        { duration: motion.highlight, easing: motion.highlightEase },
      ),
      copy.animate(
        {
          opacity,
          transform: entering
            ? [offset, "translateY(0)"]
            : ["translateY(0)", offset],
        },
        {
          duration: entering ? motion.enter : motion.exit,
          delay: entering ? motion.enterDelay : 0,
          easing: entering ? motion.enterEase : motion.exitEase,
          fill: "backwards",
        },
      ),
    );
  }

  function show(index, transition = true) {
    if (index === active) return;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    const previous = active;
    active = index;
    panels.forEach((panel, i) => {
      panel.inert = i !== active;
    });
    if (previous < 0 || !transition) return;
    const direction = Math.sign(active - previous);
    animate(panels[previous], false, direction);
    animate(panels[active], true, direction);
    busyUntil =
      performance.now() +
      Math.max(motion.exit, motion.enterDelay + motion.enter, motion.highlight);
  }

  function sync() {
    if (!enabled) return;
    const { start, step, before, after } = bounds();
    const index = Math.max(
      0,
      Math.min(last, Math.round((scrollY - start) / step)),
    );
    show(index, !before && !after);
  }

  function goTo(index) {
    const { start, step } = bounds();
    // All stops put the same sticky stage at the same screen coordinates.
    lenis.scrollTo(Math.round(start + index * step), { immediate: true });
    show(index);
  }

  function layout() {
    if (events.signal.aborted) return;
    const wasEnabled = enabled;
    enabled = media.matches;
    section.style.setProperty(
      "--_story-distance",
      `${last * motion.stepHeight}svh`,
    );
    section.toggleAttribute("data-pinned", enabled);
    panels.forEach((panel) => panel.toggleAttribute("data-staged", enabled));
    stage.style.removeProperty("--_story-step-height");
    stage.style.removeProperty("--_story-art-height");
    if (enabled) {
      // Reserve the tallest open slide so the title and artwork never shift.
      const closed = panels.filter((panel) =>
        panel.hasAttribute("data-collapsed"),
      );
      closed.forEach((panel) => panel.removeAttribute("data-collapsed"));
      const styles = getComputedStyle(stage);
      const room =
        stage.clientHeight -
        parseFloat(styles.paddingTop) -
        parseFloat(styles.paddingBottom) -
        parseFloat(styles.rowGap);
      // On phones the title scrolls above the stage. Give its space to the artwork.
      if (mobile.matches) {
        const copyHeight = Math.max(
          ...panels.map(
            (panel) => panel.querySelector("[data-step-copy]").offsetHeight,
          ),
        );
        const gap = parseFloat(getComputedStyle(panels[0]).rowGap);
        const artHeight = Math.floor(room - copyHeight - gap);
        stage.style.setProperty("--_story-art-height", `${artHeight}px`);
      }
      const height = panels[0].offsetHeight;
      const titleHeight = mobile.matches
        ? 0
        : stage.firstElementChild.offsetHeight;
      enabled = titleHeight + height <= room + 1;
      if (enabled)
        stage.style.setProperty("--_story-step-height", `${height}px`);
      closed.forEach((panel) => panel.setAttribute("data-collapsed", ""));
    }
    if (enabled) {
      bleed = parseFloat(getComputedStyle(section).paddingTop);
      sync();
    } else {
      reset();
    }
    if (wasEnabled !== enabled) lenis.resize();
  }

  function reset() {
    enabled = false;
    active = -1;
    busyUntil = 0;
    lastWheel = -Infinity;
    animations.forEach((animation) => animation.cancel());
    animations = [];
    section.removeAttribute("data-pinned");
    section.style.removeProperty("--_story-distance");
    stage.style.removeProperty("--_story-step-height");
    stage.style.removeProperty("--_story-art-height");
    panels.forEach((panel) => {
      panel.removeAttribute("data-staged");
      panel.inert = false;
    });
  }

  // Consume input only while entering or advancing through the pinned section.
  // At the outer stops, outward gestures pass straight back to Lenis.
  function stepBy(delta, wheel = false) {
    const now = performance.now();
    const { start, end, before, after } = bounds();
    const direction = Math.sign(delta);
    const target = lenis.targetScroll + delta;
    if (before && (direction < 0 || target < start)) return false;
    if (after && (direction > 0 || target > end)) return false;
    const momentum =
      wheel &&
      direction === lastDirection &&
      now - lastWheel < motion.wheelRest;
    const busy = now < busyUntil || momentum;
    const next = active + direction;
    if (!before && !after && !busy && (next < 0 || next > last)) return false;
    if (wheel) {
      lastWheel = now;
      lastDirection = direction;
    }
    if (busy) return true;
    if (before || after) {
      busyUntil = now + motion.arrival;
      lenis.scrollTo(before ? start : end, {
        duration: motion.arrival / 1000,
        easing: (t) => 1 - (1 - t) ** 3,
        programmatic: false,
      });
    } else {
      goTo(next);
    }
    return true;
  }

  function onInput({ event, deltaX, deltaY }) {
    if (!enabled || event.ctrlKey || event.defaultPrevented) return;
    if (event.type === "touchstart") {
      swipe = 0;
      swipeUsed = false;
      return;
    }
    if (!deltaY || Math.abs(deltaX) > Math.abs(deltaY) || !event.cancelable)
      return;
    if (event.type === "wheel") {
      if (!stepBy(deltaY, true)) return;
    } else if (event.type === "touchmove" && event.touches.length === 1) {
      const { before, after } = bounds();
      if (!swipeUsed) {
        if (before || after) return;
        if ((active === 0 && deltaY < 0) || (active === last && deltaY > 0))
          return;
        swipe += deltaY;
        if (Math.abs(swipe) >= motion.swipeDistance) swipeUsed = stepBy(swipe);
      }
    } else return;
    event.preventDefault();
    return false;
  }

  const collapsePanels = panels
    .map((panel) => initReadMore(panel, events.signal))
    .filter(Boolean);
  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) collapsePanels.forEach((collapse) => collapse());
  });
  visibility.observe(section);
  document.addEventListener(
    "keydown",
    (event) => {
      if (
        !enabled ||
        event.defaultPrevented ||
        event.altKey ||
        event.metaKey ||
        event.ctrlKey
      )
        return;
      if (
        event.target.closest("input, textarea, select, [contenteditable]") ||
        (event.target.closest("button") && event.key === " ")
      )
        return;
      const direction = {
        ArrowDown: 1,
        ArrowUp: -1,
        PageDown: 1,
        PageUp: -1,
        " ": event.shiftKey ? -1 : 1,
      }[event.key];
      if (
        direction &&
        stepBy(
          direction * (event.key.startsWith("Arrow") ? 40 : innerHeight * 0.85),
        )
      ) {
        event.preventDefault();
      }
    },
    options,
  );
  window.addEventListener("scroll", sync, { passive: true, ...options });
  window.addEventListener("resize", layout, options);
  media.addEventListener("change", layout, options);
  layout();
  document.fonts.ready.then(layout);

  return {
    onInput,
    destroy() {
      visibility.disconnect();
      events.abort();
      reset();
    },
  };
}
