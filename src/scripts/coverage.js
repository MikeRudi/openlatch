import { columns } from "./coverage-data.js";

// Milliseconds. The homepage uses sample decisions, never live agent data.
const coverageMotion = {
  allowInterval: 1000 / 3.5,
  singleAgentInterval: 1000,
  allowFade: 1800,
  firstDecision: 1200,
  decisionInterval: [1500, 2300],
  chipIn: 240,
  chipHold: 2960,
  chipOut: 160,
  chipScale: 0.9,
  recordSlide: 450,
  gatewayFade: 350,
  counterInterval: 250,
  decisionsPerSecond: 104,
  ease: "cubic-bezier(.2,.8,.2,1)",
};

const pick = (items) => items[Math.floor(Math.random() * items.length)];
const motion = coverageMotion;

function sample(cell, action, age = 0) {
  const date = new Date(Date.now() - age);
  const time =
    date.toTimeString().slice(0, 8) +
    "." +
    String(date.getMilliseconds()).padStart(3, "0");
  return { cell, action, time, timestamp: date.getTime() };
}

function makeCell(button, index) {
  const row = button.closest("[data-agent]");
  const column = columns[Number(button.dataset.cell)];
  const chip = button.querySelector("[data-chip]");
  const cell = {
    agent: row.dataset.agent,
    logo: row.querySelector("img").src,
    chip,
    button,
    column,
    index,
    initial: chip.dataset.verdict,
    animation: null,
  };
  const { decisions, allows } = column;
  const rowIndex = Math.floor(index / columns.length);
  const decision = decisions[(rowIndex + index) % decisions.length];
  const current =
    decision.verdict === cell.initial
      ? decision
      : decisions.find((item) => item.verdict === cell.initial);
  const age = index * 700;
  cell.history = [
    sample(cell, current || allows[0], current ? 32000 - age : 41000 + age),
    sample(cell, current ? allows[0] : decision, 82000 + age),
    sample(cell, allows[1], 123000 + age),
  ];
  return cell;
}

function clearChip(cell) {
  cell.animation?.cancel();
  cell.animation = null;
  delete cell.chip.dataset.verdict;
}

function light(cell, verdict, initial = false) {
  clearChip(cell);
  cell.chip.dataset.verdict = verdict;
  const { chipIn, chipHold, chipOut, chipScale, ease, allowFade } = motion;
  const duration = chipIn + chipHold + chipOut;
  const allowed = verdict === "Allow";
  const frames = allowed
    ? [{ opacity: 1 }, { opacity: 0 }]
    : [
        {
          opacity: initial ? 1 : 0,
          scale: initial ? 1 : chipScale,
          easing: ease,
        },
        { opacity: 1, scale: 1, offset: chipIn / duration },
        { opacity: 1, scale: 1, offset: 1 - chipOut / duration },
        { opacity: 0, scale: chipScale },
      ];
  cell.animation = cell.chip.animate(frames, {
    duration: allowed ? allowFade : duration,
  });
  cell.animation.onfinish = () => clearChip(cell);
}

function fillEntry(entry, item, push) {
  entry.hidden = !item;
  if (!item) return;
  const { cell, action, time } = item;
  const [stamp, agent, command, verdict, policy, team] = entry.children;
  stamp.textContent = time;
  if (agent.firstElementChild.src !== cell.logo)
    agent.firstElementChild.src = cell.logo;
  agent.lastElementChild.textContent = cell.agent;
  command.textContent = action.command;
  verdict.dataset.verdict = action.verdict;
  verdict.textContent = action.verdict;
  policy.textContent = action.policy;
  team.textContent = action.team;
  if (push) {
    const first = entry === entry.parentElement.firstElementChild;
    entry.animate(
      [
        { translate: first ? "0 -25%" : "0 -100%", opacity: first ? 0 : 0.8 },
        { translate: "0 0" },
      ],
      { duration: motion.recordSlide, easing: motion.ease },
    );
  }
}

export function initCoverage(root) {
  const events = new AbortController();
  const options = { signal: events.signal };
  const all = (selector) => [...root.querySelectorAll(selector)];
  const get = (selector) => root.querySelector(selector);
  const filters = all("[data-team]");
  const select = get("[data-team-select]");
  const agentSelect = get("[data-agent-select]");
  const rows = all("[data-agent]");
  const singleAgent = matchMedia("(width < 64rem)");
  const compare = get("[data-compare]");
  const playback = get("[data-coverage-play]");
  const statNote = get("[data-stat-note]");
  const title = get("[data-record-title]");
  const entries = all("[data-entry]");
  const empty = get("[data-empty]");
  const cells = all("[data-cell]").map(makeCell);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let paused = reduced.matches;
  let team = "All";
  let gateway = false;
  let inspected = null;
  let pinned = null;
  let focusCell = cells[0];

  // Keep three earlier examples per cell, including before the first frame.
  const examples = cells
    .flatMap((cell) => cell.history)
    .sort((a, b) => b.timestamp - a.timestamp);
  const recent = [];
  const visible = (cell) =>
    (!singleAgent.matches || cell.agent === agentSelect.value) &&
    (!gateway || cell.column.gateway);
  const matches = (action) =>
    team === "All" ? action.verdict !== "Allow" : action.team === team;
  const latest = () =>
    [...recent, ...examples]
      .filter(({ cell, action }) => visible(cell) && matches(action))
      .slice(0, entries.length);

  function renderRecord(push = false) {
    const list = inspected ? inspected.history : latest();
    const context = inspected
      ? [inspected.agent, inspected.column.name]
      : [singleAgent.matches && agentSelect.value, team !== "All" && team].filter(Boolean);
    const heading = ["Decision record", ...context].join(" · ");
    if (title.textContent !== heading) title.textContent = heading;
    empty.hidden = list.length > 0;
    if (!list.length)
      empty.textContent = `No ${team} decisions in the two action types visible to a gateway.`;
    entries.forEach((entry, i) => fillEntry(entry, list[i], push));
  }

  function inspect(cell) {
    if (cell === inspected) return;
    inspected?.button.removeAttribute("data-inspecting");
    inspected = cell;
    cell?.button.setAttribute("data-inspecting", "");
    renderRecord();
  }

  function setFocus(cell) {
    focusCell.button.tabIndex = -1;
    focusCell = cell;
    cell.button.tabIndex = 0;
  }

  function navigate(event, cell) {
    const verticalStep = singleAgent.matches ? 1 : columns.length;
    const arrows = {
      ArrowUp: -verticalStep,
      ArrowDown: verticalStep,
      ArrowLeft: -1,
      ArrowRight: 1,
    };
    const step = arrows[event.key];
    if (!step) return;
    event.preventDefault();
    let next = cell;
    do {
      next = cells[next.index + step];
      if (
        !next ||
        (Math.abs(step) === 1 &&
          next.button.closest("tr") !== cell.button.closest("tr"))
      )
        return;
    } while (!visible(next));
    pinned = null;
    setFocus(next);
    next.button.focus();
    inspect(next);
  }

  for (const cell of cells) {
    const button = cell.button;
    button.addEventListener(
      "pointerenter",
      (event) => {
        if (!pinned && event.pointerType === "mouse") inspect(cell);
      },
      options,
    );
    button.addEventListener(
      "pointerleave",
      () => {
        if (!pinned && inspected === cell) inspect(null);
      },
      options,
    );
    button.addEventListener(
      "focus",
      () => {
        setFocus(cell);
        if (button.matches(":focus-visible")) inspect(cell);
      },
      options,
    );
    button.addEventListener(
      "blur",
      () => {
        if (inspected === cell) {
          pinned = null;
          inspect(null);
        }
      },
      options,
    );
    button.addEventListener(
      "click",
      () => {
        pinned = pinned === cell ? null : cell;
        inspect(pinned);
      },
      options,
    );
    button.addEventListener(
      "keydown",
      (event) => navigate(event, cell),
      options,
    );
  }
  document.addEventListener(
    "pointerdown",
    (event) => {
      if (pinned && !root.contains(event.target)) {
        pinned = null;
        inspect(null);
      }
    },
    options,
  );
  root.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape") {
        pinned = null;
        inspect(null);
      }
    },
    options,
  );

  let elapsed = 0;
  let nextAllow = motion.allowInterval;
  let nextDecision = motion.firstDecision;
  let nextCount = 0;
  let inView = false;
  let timer;
  let lastTick;
  const initialCount = 6808;
  const playing = () => inView && !document.hidden && !paused;

  function updateCounter() {
    const count =
      initialCount + Math.round((elapsed * motion.decisionsPerSecond) / 1000);
    statNote.textContent = gateway
      ? "6 of 8 kinds of action run unchecked"
      : count.toLocaleString("en-US") + " decisions recorded this session";
  }

  function emit(allow, record = false) {
    const available = cells.filter(
      (cell) => visible(cell) && !cell.animation && cell !== inspected,
    );
    const candidates = available.filter(
      ({ column }) => allow || column.decisions.some(matches),
    );
    if (!candidates.length) return;
    const cell = pick(candidates);
    const action = pick(
      allow ? cell.column.allows : cell.column.decisions.filter(matches),
    );
    const item = sample(cell, action);
    light(cell, action.verdict);
    cell.history.unshift(item);
    cell.history.length = entries.length;
    if (record) {
      recent.unshift(item);
      if (recent.length > 60) recent.pop();
      if (!inspected) renderRecord(true);
    }
  }

  function tick() {
    const now = performance.now();
    elapsed += now - lastTick;
    lastTick = now;
    if (elapsed >= nextAllow) {
      if (team === "All" || team === "Engineering") emit(true);
      nextAllow = elapsed + (singleAgent.matches ? motion.singleAgentInterval : motion.allowInterval);
    }
    if (elapsed >= nextDecision) {
      emit(team === "Engineering", true);
      const [min, max] = motion.decisionInterval;
      nextDecision = elapsed + min + Math.random() * (max - min);
    }
    if (elapsed >= nextCount) {
      if (!gateway) updateCounter();
      nextCount = elapsed + motion.counterInterval;
    }
    timer = setTimeout(
      tick,
      Math.max(1, Math.min(nextAllow, nextDecision, nextCount) - elapsed),
    );
  }

  function syncPlayback() {
    clearTimeout(timer);
    playback.setAttribute("aria-pressed", String(!paused));
    playback.setAttribute(
      "aria-label",
      paused ? "Play coverage animation" : "Pause coverage animation",
    );
    const running = playing();
    for (const { animation } of cells) {
      if (running) animation?.play();
      else animation?.pause();
    }
    if (running) {
      lastTick = performance.now();
      tick();
    }
  }

  function refresh() {
    pinned = null;
    inspect(null);
    select.value = team;
    for (const row of rows) {
      row.toggleAttribute("data-selected", row.dataset.agent === agentSelect.value);
    }
    filters.forEach((button) =>
      button.setAttribute("aria-pressed", String(button.dataset.team === team)),
    );
    compare.setAttribute("aria-pressed", String(gateway));
    root.toggleAttribute("data-gateway", gateway);
    if (!visible(focusCell)) setFocus(cells.find(visible));
    get("[data-stat-label]").textContent = gateway
      ? "Seen by a gateway"
      : "Gaps in coverage";
    get("[data-stat-number]").textContent = gateway ? "2 of 8" : "0";
    updateCounter();
    for (const cell of cells) {
      clearChip(cell);
      if (team === "All" && cell.initial && visible(cell))
        light(cell, cell.initial, true);
    }
    if (team !== "All") {
      for (const item of latest()) light(item.cell, item.action.verdict, true);
    }
    renderRecord();
    nextDecision = elapsed + motion.firstDecision;
    syncPlayback();
  }

  for (const button of filters) {
    button.addEventListener(
      "click",
      () => {
        team = button.dataset.team;
        refresh();
      },
      options,
    );
  }
  agentSelect.addEventListener("change", refresh, options);
  singleAgent.addEventListener("change", refresh, options);
  select.addEventListener(
    "change",
    () => {
      team = select.value;
      refresh();
    },
    options,
  );
  compare.addEventListener(
    "click",
    () => {
      gateway = !gateway;
      refresh();
      if (!paused) {
        all(gateway ? "[data-blind]" : "td[data-unseen]").forEach((node) =>
          node.animate(
            { opacity: [0, 1] },
            { duration: motion.gatewayFade, easing: motion.ease },
          ),
        );
      }
    },
    options,
  );
  playback.addEventListener(
    "click",
    () => {
      paused = !paused;
      syncPlayback();
    },
    options,
  );
  reduced.addEventListener(
    "change",
    () => {
      paused = reduced.matches;
      syncPlayback();
    },
    options,
  );
  document.addEventListener("visibilitychange", syncPlayback, options);
  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    syncPlayback();
  });
  root.setAttribute("data-coverage-ready", "");
  refresh();
  observer.observe(root);

  return () => {
    observer.disconnect();
    events.abort();
    paused = true;
    gateway = false;
    team = "All";
    agentSelect.selectedIndex = 0;
    recent.length = 0;
    elapsed = 0;
    refresh();
    clearTimeout(timer);
    for (const cell of cells) {
      clearChip(cell);
      if (cell.initial) cell.chip.dataset.verdict = cell.initial;
    }
    root.removeAttribute("data-coverage-ready");
    root.removeAttribute("data-gateway");
  };
}
