// Fixed simulation ticks keep a shared flight independent of display refresh rate.
export type Point = { x: number; y: number };
export type Burn = [tick: number, heading: number, speed: number];
export type Planet = Point & { radius: number; mass: number };
export type Field = { planets: Planet[]; pilots: Point[]; gate: Point };
export type Frame = Point & { heading: number; mask: number };
export const origin = { x: 62, y: 280 };
export const distance = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y);
export const rescued = (mask: number) =>
  Number(Boolean(mask & 1)) +
  Number(Boolean(mask & 2)) +
  Number(Boolean(mask & 4));
export const dayNumber = () => Math.floor(Date.now() / 86400000);
export const sectorNames = [
  "First light",
  "Blue hour",
  "Ember belt",
  "Silent coast",
  "Twin suns",
  "Red shift",
  "Cold front",
  "Mirror sea",
  "Tidal lock",
  "Nightfall",
  "Solar storm",
  "Last horizon",
];

export function simulate(field: Field, burns: Burn[]) {
  const frames: Frame[] = [{ ...origin, heading: 0, mask: 0 }];
  let { x, y } = origin,
    vx = 0,
    vy = 0,
    mask = 0,
    index = 0;
  function finish(end: "docked" | "impact" | "lost" | "timeout") {
    const score =
      end === "docked"
        ? rescued(mask) * 1000 +
          (3 - index) * 250 +
          Math.max(0, 600 - frames.length)
        : 0;
    return { frames, end, score };
  }
  for (let tick = 0; tick < 600; tick++) {
    const burn = burns[index];
    if (burn?.[0] === tick) {
      const angle = (burn[1] * Math.PI) / 180;
      vx = (Math.cos(angle) * burn[2]) / 10;
      vy = (Math.sin(angle) * burn[2]) / 10;
      index++;
    }
    for (const planet of field.planets) {
      const dx = planet.x - x,
        dy = planet.y - y;
      const force = planet.mass / Math.max(1, dx * dx + dy * dy) ** 1.5;
      vx += force * dx;
      vy += force * dy;
    }
    x += vx;
    y += vy;
    const p = { x, y };
    field.pilots.forEach((pilot, i) => {
      if (distance(p, pilot) <= 30) mask |= 1 << i;
    });
    frames.push({ ...p, mask, heading: (Math.atan2(vy, vx) * 180) / Math.PI });
    if (field.planets.some((body) => distance(body, p) < body.radius + 6))
      return finish("impact");
    if (x < 0 || x > 900 || y < 0 || y > 560) return finish("lost");
    if (distance(p, field.gate) < 33) return finish("docked");
  }
  return finish("timeout");
}
export type Run = ReturnType<typeof simulate>;

// Place objectives along a verified single-launch route, with room to improvise.
export function generate(seed: number) {
  let state = (seed + 101) >>> 0;
  const random = () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
  for (let i = 0; i < 360; i++) {
    const angle = Math.round(random() * 76 - 38);
    const speed = seed === 1 ? 32 : 26 + Math.floor(random() * 13);
    const planets = Array.from(
      { length: seed < 4 ? 1 : seed < 8 ? 2 : 3 },
      (_, j) => {
        const radius = Math.round(38 + random() * 30);
        return {
          x:
            (seed < 4 ? 450 : seed < 8 ? 290 + 310 * j : 235 + 220 * j) +
            random() * 64 -
            32,
          y: 105 + random() * 350,
          radius,
          mass: radius * (seed < 4 ? 6 : 8),
        };
      },
    );
    const solution: Burn = [0, angle, speed];
    const { frames } = simulate(
      { planets, pilots: [], gate: { x: -900, y: -900 } },
      [solution],
    );
    const gateIndex = frames.findIndex((p) => p.x >= 822);
    if (gateIndex < 0) continue;
    const path = frames.slice(0, gateIndex + 1);
    if (path.some((p) => p.y < 52 || p.y > 508)) continue;
    const gate = path[gateIndex];
    const pilots = [0.2, 0.48, 0.76].map(
      (f) => path[Math.floor(f * gateIndex)],
    );
    if (
      [...pilots, gate].some((p) =>
        planets.some((b) => distance(p, b) < b.radius + 42),
      )
    )
      continue;
    if (!path.some((p) => Math.abs(p.heading - angle) > 24)) continue;
    if (
      pilots.some((p, j) => distance(p, j ? pilots[j - 1] : origin) < 100) ||
      distance(pilots[2], gate) < 100
    )
      continue;
    const field = { planets, pilots, gate };
    if (simulate(field, [solution]).score >= 3000) return { field, solution };
  }
  // A known open corridor if generation exhausts the search budget.
  const planets = [{ x: 420, y: 455, mass: 120, radius: 62 }];
  const solution: Burn = [0, -6, 32];
  const { frames } = simulate(
    { planets, pilots: [], gate: { x: 825, y: 280 } },
    [solution],
  );
  return {
    field: {
      planets,
      pilots: [frames[48], frames[108], frames[172]],
      gate: frames[220],
    },
    solution,
  };
}

export function decode(text: string | undefined, field: Field) {
  if (
    !text ||
    text.length > 64 ||
    !/^\d+,-?\d+,\d+(;\d+,-?\d+,\d+){0,2}$/.test(text)
  )
    return null;
  const burns = text.split(";").map((b) => b.split(",").map(Number) as Burn);
  if (
    burns.some(
      ([t, a, v], i) =>
        Math.abs(a) > 180 ||
        v < 18 ||
        v > 44 ||
        (i ? t <= burns[i - 1][0] : t !== 0),
    )
  )
    return null;
  const run = simulate(field, burns);
  return run.score && burns[burns.length - 1][0] < run.frames.length - 1
    ? run
    : null;
}
