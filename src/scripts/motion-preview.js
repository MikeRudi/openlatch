import hero from "@/assets/motion/home-hero.html?raw";
import grid from "@/assets/motion/coverage-grid.html?raw";
import faq from "@/assets/motion/questions.json";
import allow from "@/assets/motion/allow.svg?raw";
import ask from "@/assets/motion/ask.svg?raw";
import block from "@/assets/motion/block.svg?raw";
import optimize from "@/assets/motion/optimize.svg?raw";
import once from "@/assets/motion/faq-once.svg?raw";
import loop from "@/assets/motion/faq-loop.svg?raw";

const data = { hero, grid, faq, allow, ask, block, optimize, once, loop };
const illustrations = {
  terminal: () => import("@/assets/motion/terminal.svg?raw"),
  white: () => import("@/assets/motion/logo-white.svg?raw"),
  black: () => import("@/assets/motion/logo-black.svg?raw"),
};

export function initMotionPreview(root) {
  const main = root.querySelector("main"),
    nav = root.querySelector("nav"),
    options = root.querySelector("#options");
  const settings = { hero: "logos", faq: "once", footer: "white" };
  const hints = {
    hero: "Hover over a moving agent to inspect its action and decision.",
    grid: "Filter by team, hover over a cell or switch to the gateway view. The data is illustrative.",
    faq: "Open a question to replay the illustration.",
    footer: "The logo repeats every 1.2 seconds.",
    terminal: "The terminal repeats every 12.9 seconds.",
    cards: "Each decision plays on its own loop of 4 to 6.5 seconds.",
  };
  const modes = {
    hero: { logos: "Logos", dots: "Dots" },
    faq: { once: "On open", loop: "Loop" },
    footer: { white: "Dark background", black: "Light background" },
  };
  let large = false,
    current = "",
    sizeFrame = () => {};
  function resetSVG() {
    for (const svg of main.querySelectorAll("svg")) svg.setCurrentTime(0);
  }
  async function showIllustration(name) {
    const target = document.createElement("section");
    target.className =
      name === "terminal"
        ? "terminal"
        : name === "black"
          ? "foot light"
          : "foot";
    main.append(target);
    try {
      const { default: svg } = await illustrations[name]();
      if (!target.isConnected) return;
      target.innerHTML =
        name === "terminal"
          ? svg
          : `<div>${svg}<h1>Free your agents. Control the actions.</h1></div>`;
      resetSVG();
    } catch {
      target.textContent =
        "Couldn’t load this animation. Select Replay to try again.";
    }
  }

  function showFaq() {
    const section = document.createElement("section");
    section.className = "faq";
    section.innerHTML =
      '<div><small>FAQ</small><h1>The hard questions, answered</h1><div class="figure">' +
      data[settings.faq] +
      '</div></div><div class="questions"></div>';
    data.faq.forEach(([question, answer], i) => {
      const row = document.createElement("details");
      row.name = "questions";
      row.innerHTML = "<summary></summary><p></p>";
      row.querySelector("summary").textContent = question;
      row.querySelector("p").textContent = answer;
      row.open = i === 0;
      row.addEventListener("toggle", () => {
        if (row.open && settings.faq === "once" && row.isConnected) resetSVG();
      });
      section.lastElementChild.append(row);
    });
    main.append(section);
  }
  function frame() {
    const hero = current === "hero",
      width = hero ? 1440 : 1475;
    let height = hero ? 900 : 1230;
    const viewport = document.createElement("div"),
      inner = document.createElement("iframe");
    viewport.id = "viewport";
    inner.width = width;
    inner.height = height;
    inner.title = hero ? "OpenLatch hero" : "OpenLatch coverage grid";
    const fonts = root.querySelector("#motion-fonts").textContent;
    const source = hero
      ? data.hero.replace(
          'data-markers="logos"',
          'data-markers="' + settings.hero + '"',
        )
      : data.grid;
    inner.srcdoc = source.replace(
      "</head>",
      () => "<style>" + fonts + "</style></head>",
    );
    const size = () => {
      const available = Math.max(
        240,
        window.innerHeight -
          main.getBoundingClientRect().top -
          window.scrollY -
          16,
      );
      const scale = large
        ? 1
        : Math.min(1, main.clientWidth / width, available / height);
      viewport.style.width = width * scale + "px";
      viewport.style.height = height * scale + "px";
      inner.style.transform = "scale(" + scale + ")";
    };
    sizeFrame = size;
    inner.addEventListener("load", async () => {
      if (!inner.isConnected || hero) return;
      const doc = inner.contentDocument;
      await doc.fonts.ready;
      if (!inner.isConnected) return;
      height = doc.querySelector("#card").offsetHeight + 48;
      inner.height = height;
      size();
    });
    viewport.append(inner);
    main.append(viewport);
    size();
  }
  function buildControls() {
    options.replaceChildren();
    for (const [value, label] of Object.entries(modes[current] || {})) {
      const button = document.createElement("button");
      button.textContent = label;
      button.setAttribute("aria-pressed", settings[current] === value);
      button.onclick = () => {
        settings[current] = value;
        show();
      };
      options.append(button);
    }
    if (current === "grid" || current === "hero") {
      const zoom = document.createElement("button");
      zoom.className = "zoom";
      zoom.textContent = large ? "Fit to screen" : "Actual size";
      zoom.onclick = () => {
        large = !large;
        main.classList.toggle("large", large);
        buildControls();
        sizeFrame();
      };
      options.append(zoom);
    }
  }
  function show() {
    const hash = location.hash.slice(1);
    const page = Object.hasOwn(hints, hash) ? hash : "hero";
    if (current !== page) large = false;
    current = page;
    for (const link of nav.children) {
      if (link.hash === "#" + page) {
        link.setAttribute("aria-current", "page");
        nav.scrollLeft =
          link.offsetLeft -
          nav.offsetLeft -
          (nav.clientWidth - link.offsetWidth) / 2;
        document.title = "OpenLatch · " + link.textContent;
      } else link.removeAttribute("aria-current");
    }
    main.replaceChildren();
    main.classList.toggle("large", large);
    sizeFrame = () => {};
    root.querySelector("#tip").textContent =
      current === "faq" && settings.faq === "loop"
        ? "The illustration repeats every 5 seconds."
        : hints[page];
    buildControls();
    if (page === "hero" || page === "grid") frame();
    if (page === "terminal") showIllustration("terminal");
    if (page === "cards")
      main.innerHTML =
        '<section class="cards">' +
        ["Allow", "Ask", "Block", "Optimize"]
          .map(
            (label) =>
              '<article class="' +
              label.toLowerCase() +
              '"><small>Decision</small><h2>' +
              label +
              "</h2>" +
              data[label.toLowerCase()] +
              "</article>",
          )
          .join("") +
        "</section>";
    if (page === "faq") showFaq();
    if (page === "footer") showIllustration(settings.footer);
    resetSVG();
    window.scrollTo(0, 0);
  }
  root.querySelector("#replay").onclick = () =>
    current === "faq" ? resetSVG() : show();
  window.addEventListener("hashchange", show);
  window.addEventListener("resize", () => sizeFrame());
  show();
}
