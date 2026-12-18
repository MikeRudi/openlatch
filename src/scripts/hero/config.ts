export type Ease =
  | "linear"
  | "power1.in"
  | "power1.out"
  | "power1.inOut"
  | "power2.inOut"
  | "sine.inOut";

export const heroMotion = {
  // Seconds unless indicated. Stacki's HeroAgents settings override these defaults.
  agentCount: 32,
  mobileCount: 12,
  speed: 1,
  driftSpeed: 12, // CSS pixels per second

  // Intro
  dotFadeIn: 0.25,
  dotEaseIn: "power1.in" as Ease,
  startDelay: 0.6,
  scanDuration: 1.8,
  revealDuration: 0.3,
  popLift: 9, // CSS pixels above the starting dot
  popScale: 1.15, // Peak logo scale before settling
  entryDuration: 1.55,
  entryEase: "sine.inOut" as Ease,
  entryArc: 30,
  labelEase: "power1.out" as Ease,

  // Decision scheduling
  firstDecision: 4.4,
  intervalMin: 1.1,
  intervalMax: 1.5,
  maxDecisions: 4,
  counterDelay: 4,
  actionsPerSecond: 96,
  counterRefresh: 0.15,

  // Decision tags. Durations include both fades, in seconds.
  tagFadeIn: 0.25,
  tagEaseIn: "power1.in" as Ease,
  tagFadeOut: 0.35,
  tagEaseOut: "power1.out" as Ease,
  allowDuration: 3.4,
  askDuration: 4.4,
  blockDuration: 3.7,
  optimizeDuration: 4,
  blockEase: "power1.inOut" as Ease,
  optimizeEase: "power1.inOut" as Ease,
  trailLifetime: 1.6,

  // Lighter density on compact screens
  tabletCount: 22,
  mobileDecisions: 1,
  tabletDecisions: 2,

  // Decision and trail effects
  exceptionChance: 0.6,
  revealFadeIn: 0.15,
  revealFadeOut: 0.18,
  revealRing: 0.3,
  trailFade: 0.9,
  trailOpacity: 0.9,
  allowBoost: 4.5,
  approvedBoost: 4,
  pulsePeriod: 0.91,
  pulseCount: 2,

  // Fractions of each decision's lifetime, from 0 to 1
  approveAt: 0.7,
  blockArrive: 0.35,
  blockReturn: 0.6,
  barrierStart: 0.3,
  barrierEnd: 0.66,
  optimizeAt: 0.3,
  optimizeEnd: 0.9,
  detourFade: 0.6,
  shortcut: 0.45,
};

export type Motion = typeof heroMotion;

export const clamp = (value: number, min = 0, max = 1) =>
  Math.max(min, Math.min(max, value));

export function ease(type: Ease, progress: number) {
  const t = clamp(progress);
  switch (type) {
    case "power1.in":
      return t * t;
    case "power1.out":
      return 1 - (1 - t) ** 2;
    case "power1.inOut":
      return t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
    case "power2.inOut":
      return t < 0.5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
    case "sine.inOut":
      return (1 - Math.cos(Math.PI * t)) / 2;
    default:
      return t;
  }
}
