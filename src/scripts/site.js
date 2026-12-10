import Lenis from "lenis";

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
  };

  const lenis = new Lenis(scrollControls);
  window.lenis = lenis;

  return () => {
    lenis.destroy();
    if (window.lenis === lenis) delete window.lenis;
  };
}

let cleanupLenis;
let designing;

const editorWatcher = new MutationObserver(() => {
  const next = document.documentElement.classList.contains("stacki-designer");
  if (next !== designing) initSite();
});

function cleanupSite() {
  editorWatcher.disconnect();
  cleanupLenis?.();
  cleanupLenis = undefined;
}

function initSite() {
  cleanupSite();
  designing = document.documentElement.classList.contains("stacki-designer");
  if (!designing && document.documentElement.dataset.smoothScroll !== "false") {
    cleanupLenis = initLenis();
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
