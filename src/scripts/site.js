import Lenis from "lenis";
import { initCoverage } from "./coverage.js";
import { initProductStory } from "./product-story.js";
import { initWordReveal } from "./word-reveal.js";

function initLenis() {
  const scrollControls = {
    lerp: 0.1,
    wheelMultiplier: 0.7,
    orientation: "vertical",
    gestureOrientation: "vertical",
    syncTouch: false,
    naiveDimensions: true,
    autoRaf: true,
    anchors: true,
    autoToggle: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
    respectReducedMotion: true,
    virtualScroll: (input) => productStory?.onInput(input),
  };

  const lenis = new Lenis(scrollControls);
  window.lenis = lenis;

  return () => {
    lenis.destroy();
    if (window.lenis === lenis) delete window.lenis;
  };
}

const footerMotion = {
  smoothingRadius: 5,
  samplesPerFrame: 2,
  preloadMargin: "240px 0px",
};

function smoothFooterLoop(loop) {
  const { smoothingRadius: radius, samplesPerFrame } = footerMotion;
  const paths = loop.getAttribute("values").split(";");
  const number = /-?\d+(?:\.\d+)?/g;
  // The export closes with a copy of the first pose. Sample it only once.
  if (paths.at(-1) === paths[0]) paths.pop();
  const poses = paths.map((path) => path.match(number).map(Number));
  const count = poses.length;
  const points = new Float64Array(poses[0].length);
  const frames = [];

  // Blend corresponding SVG points across the seam as well as through the turn.
  for (let i = 0; i < count * samplesPerFrame; i++) {
    const time = i / samplesPerFrame;
    points.fill(0);
    for (let k = Math.ceil(time - radius); k < time + radius; k++) {
      const pose = poses[(k + count) % count];
      const weight =
        (1 + Math.cos((Math.PI * (k - time)) / radius)) / (2 * radius);
      for (let j = 0; j < points.length; j++) points[j] += pose[j] * weight;
    }
    let index = 0;
    frames.push(paths[0].replace(number, () => points[index++].toFixed(2)));
  }
  loop.removeAttribute("keyTimes");
  loop.setAttribute("values", [...frames, frames[0]].join(";"));
  loop.parentElement.setAttribute("d", frames[0]);
}

function initFooterMark(root) {
  const duration = Number(root.dataset.footerMark);
  const still = root.firstElementChild;
  if (!still || duration <= 0) return;

  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let visible = false;
  let loading = false;
  let animated;

  async function loadMark() {
    const { default: source } =
      await import("@/assets/motion/logo-white.svg?raw");
    const svg = new DOMParser().parseFromString(
      source,
      "image/svg+xml",
    ).documentElement;
    svg.setAttribute("class", still.getAttribute("class"));
    const loop = svg.querySelector("animate");
    smoothFooterLoop(loop);
    loop.setAttribute("dur", `${duration}s`);
    return svg;
  }

  async function updateMark() {
    if (reduced.matches) {
      if (animated?.parentNode === root) animated.replaceWith(still);
      return;
    }
    if (!visible) {
      if (animated?.parentNode === root) animated.pauseAnimations();
      return;
    }
    if (loading) return;
    if (!animated) {
      loading = true;
      try {
        animated = await loadMark();
      } catch {
        return;
      } finally {
        loading = false;
      }
    }
    if (!visible || reduced.matches) return;
    if (animated.parentNode === root) {
      animated.unpauseAnimations();
      return;
    }
    still.replaceWith(animated);
    // Start the SVG clock after its first paint so Chromium advances immediately.
    animated.pauseAnimations();
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        if (visible && animated.parentNode === root) animated.unpauseAnimations();
      });
    });
  }

  const observer = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      updateMark();
    },
    { rootMargin: footerMotion.preloadMargin },
  );
  observer.observe(root);
  reduced.addEventListener("change", updateMark);
  return () => {
    observer.disconnect();
    reduced.removeEventListener("change", updateMark);
    visible = false;
    if (animated?.parentNode === root) animated.replaceWith(still);
  };
}

let cleanupLenis;
let cleanupFooterMark;
let cleanupHero;
let cleanupWordReveal;
let cleanupCoverage;
let productStory;
let designing;

const editorWatcher = new MutationObserver(() => {
  const next = document.documentElement.classList.contains("stacki-designer");
  if (next !== designing) initSite();
});

function cleanupSite() {
  editorWatcher.disconnect();
  cleanupFooterMark?.();
  cleanupFooterMark = undefined;
  productStory?.destroy();
  productStory = undefined;
  cleanupLenis?.();
  cleanupLenis = undefined;
  cleanupHero?.();
  cleanupHero = undefined;
  cleanupWordReveal?.();
  cleanupWordReveal = undefined;
  cleanupCoverage?.();
  cleanupCoverage = undefined;
}

function initSite() {
  cleanupSite();
  designing = document.documentElement.classList.contains("stacki-designer");
  if (!designing && document.documentElement.dataset.smoothScroll !== "false") {
    cleanupLenis = initLenis();
    const story = document.querySelector("[data-product-story]");
    if (story) productStory = initProductStory(story, window.lenis);
  }
  const intro = document.querySelector("[data-word-reveal]");
  if (intro && !designing) cleanupWordReveal = initWordReveal(intro);
  const mark = document.querySelector("[data-footer-mark]");
  if (mark && !designing) cleanupFooterMark = initFooterMark(mark);
  const coverage = document.querySelector("[data-coverage]");
  if (coverage && !designing) cleanupCoverage = initCoverage(coverage);
  const hero = document.querySelector("[data-hero-agents]");
  if (hero) {
    let cancelled = false;
    cleanupHero = () => {
      cancelled = true;
    };
    import("./hero/index").then(({ initHero }) => {
      if (!cancelled && hero.isConnected)
        cleanupHero = initHero(hero, designing);
    });
  }
  editorWatcher.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
}

initSite();
document.addEventListener("astro:page-load", initSite);
document.addEventListener("astro:before-swap", cleanupSite);

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    cleanupSite();
    document.removeEventListener("astro:page-load", initSite);
    document.removeEventListener("astro:before-swap", cleanupSite);
  });
}
