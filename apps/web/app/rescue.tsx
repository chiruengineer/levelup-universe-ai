import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import {
  Pause,
  Play,
  RotateCcw,
  Share2,
  SkipForward,
  Orbit,
} from "lucide-react";
import {
  type Burn,
  type Point,
  generate,
  simulate,
  decode,
  rescued,
  dayNumber,
  sectorNames,
} from "./trajectory";

const dots = Array.from({ length: 160 }, (_, i) => ({
  x: (i * 233.78) % 900,
  y: (i * i * 17.2) % 560,
  r: 0.5 + (i % 5) * 0.3,
}));
const line = (points: Point[]) =>
  points.map((p) => p.x.toFixed(1) + "," + p.y.toFixed(1)).join(" ");
const shift = (p: Point) => "translate(" + p.x + " " + p.y + ")";
function Craft({ p, angle }: { p: Point; angle: number }) {
  return (
    <g transform={shift(p) + " rotate(" + angle + ")"}>
      <path d="M-8 -6 L-38 0 L-8 6Z" fill="#67fcff" />
      <path
        d="M-17 -17 L22 0 L-17 17 L-9 0Z"
        fill="#fafaff"
        stroke="#718bff"
        strokeWidth="2"
      />
      <path d="M-12 -12 L-2 -3 L12 0 L-2 3 L-12 12 L-6 0Z" fill="#5655d5" />
    </g>
  );
}

export function RescueCard() {
  return (
    <a className="rescueCard" href="#rescue/1">
      <div className="tag">New　/　Solo & replay races</div>
      <h2>Orbit Rescue</h2>
      <p>
        Three missing pilots. One escape gate. Bend your flight around a planet,
        then dare a friend to fly it faster.
      </p>
      <span className="primary">
        Fly a rescue <Play size={16} />
      </span>
    </a>
  );
}

export default function Rescue({ route }: { route: string }) {
  const [, id, code] = route.split("/");
  const today = dayNumber();
  const seed = /^([1-9]|1[0-2]|[1-9]\d{4})$/.test(id) ? Number(id) : 1;
  const daily = seed > 12;
  const key = "orbit-v1-" + seed;
  const { field, solution } = useMemo(() => generate(seed), [seed]);
  const [best, save] = useState(""),
    [portrait, resize] = useState(false),
    [notice, notify] = useState("");
  const [tick, seek] = useState(0),
    [running, fly] = useState(false),
    [history, store] = useState<Burn[]>([]);
  const [angle, aim] = useState(0),
    [power, boost] = useState(32),
    [slow, slowDown] = useState(false);
  const [showGhost, toggle] = useState(true);
  const board = useRef<SVGGElement>(null);
  const rival = useMemo(() => decode(code, field), [code, field]);
  const local = useMemo(() => decode(best, field), [best, field]);
  const ghost = rival || local;
  const routeLine = useMemo(() => (ghost ? line(ghost.frames) : ""), [ghost]);
  useEffect(() => {
    const media = matchMedia("(max-width:650px)");
    const sync = () => resize(media.matches);
    sync();
    media.addEventListener("change", sync);
    slowDown(matchMedia("(prefers-reduced-motion: reduce)").matches);
    try {
      save(localStorage.getItem(key) || "");
    } catch {}
    return () => media.removeEventListener("change", sync);
  }, [key]);
  const previous = useMemo(
    () => history.filter((b) => b[0] < tick),
    [history, tick],
  );
  const flight = useMemo(() => simulate(field, history), [field, history]);
  const frame = flight.frames[tick];
  const finished = history.length > 0 && tick === flight.frames.length - 1;
  const canAim = !finished && !running && previous.length < 3;
  const planned = useMemo(
    () =>
      canAim ? simulate(field, [...previous, [tick, angle, power]]) : null,
    [field, previous, tick, angle, power, canAim],
  );
  const count = rescued(frame.mask);
  const win = finished && flight.end === "docked" && count === 3;
  const score = finished && flight.end === "docked" ? flight.score : 0;
  const shareCode = history.map((b) => b.join(",")).join(";");
  useEffect(() => {
    if (!running) return;
    const start = performance.now();
    const from = Number(board.current?.dataset.tick || 0);
    let raf = 0;
    function step(now: number) {
      const n = Math.min(
        flight.frames.length - 1,
        from + Math.floor(Math.max(0, now - start) / (slow ? 34 : 16)),
      );
      seek(n);
      if (n === flight.frames.length - 1) fly(false);
      else raf = requestAnimationFrame(step);
    }
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [running, flight, slow]);
  useEffect(() => {
    if (score > 0 && score > (local?.score || 0)) {
      save(shareCode);
      try {
        localStorage.setItem(key, shareCode);
      } catch {
        notify("Storage unavailable. This record lasts until you leave.");
      }
    }
  }, [score, local, shareCode, key]);
  function point(e: PointerEvent<SVGSVGElement>) {
    const matrix = board.current?.getScreenCTM();
    if (!matrix || !canAim) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      matrix.inverse(),
    );
    if (Math.hypot(p.x - frame.x, p.y - frame.y) > 10)
      aim(
        Math.round((Math.atan2(p.y - frame.y, p.x - frame.x) * 180) / Math.PI),
      );
  }
  function launch() {
    if (running) {
      fly(false);
      aim(Math.round(frame.heading));
      return;
    }
    if (canAim) store([...previous, [tick, angle, power]]);
    fly(true);
  }
  function reset() {
    fly(false);
    seek(0);
    store([]);
    notify("");
  }
  async function share() {
    const url = location.origin + "/#rescue/" + seed + "/" + shareCode;
    try {
      if (navigator.share)
        await navigator.share({
          title: "Orbit Rescue",
          text: "Beat my " + score + " point flight!",
          url,
        });
      else {
        await navigator.clipboard.writeText(url);
        notify("Replay link copied");
      }
    } catch {
      notify(url);
    }
  }
  const preview = planned?.frames.slice(tick) ?? [];
  const path = flight.frames.slice(0, tick + 1);
  const color = win ? "#80ffcb" : finished ? "#ff996d" : "#57f9ff";
  return (
    <section className="rescue">
      <div className="row justify-between wrap">
        <div>
          <div className="tag">
            Orbital flight　/　{daily ? "Daily rescue" : "Sector " + seed}
          </div>
          <h2>Orbit Rescue</h2>
        </div>
        <div className="row">
          <select
            aria-label="Sector"
            value={seed}
            onChange={(e) => (location.hash = "rescue/" + e.target.value)}
          >
            {sectorNames.map((name, i) => (
              <option key={name} value={i + 1}>
                {i + 1} · {name}
              </option>
            ))}
            <option value={today}>Today’s rescue</option>
            {daily && seed !== today && (
              <option value={seed}>Past rescue</option>
            )}
          </select>
          {seed !== today && (
            <a className="pill" href={"#rescue/" + today}>
              Daily
            </a>
          )}
        </div>
      </div>
      {code && !rival && (
        <p role="alert">Replay unavailable. You can still fly the map.</p>
      )}
      <div className="cockpit">
        <div>
          <div className="hud">
            <b>✦ {count}/3 pilots</b>
            <span>{Math.max(0, 3 - previous.length)} {previous.length === 2 ? "burn" : "burns"}</span>
            <span>{(tick * 0.016).toFixed(2)} s</span>
            <span>Best {local?.score || "—"}</span>
          </div>
          {portrait && (
            <div className="flightHint">
              {finished
                ? score
                  ? `${win ? "Full rescue" : "Docked"} · ${score} pts ↓`
                  : "Missed the gate · Rewind to try again"
                : running
                  ? "Pause to steer or rewind"
                  : tick
                    ? canAim ? "Resume for free or redirect with a burn" : "Resume or rewind to an earlier burn"
                    : "Drag to aim · Collect 3 pilots → green gate"}
            </div>
          )}
          <svg
            className="space"
            role="img"
            aria-label="Flight map. Aim toward the gold pilots and reach the green gate. Use sliders for keyboard control."
            viewBox={portrait ? "0 0 560 900" : "0 0 900 560"}
            onPointerDown={(e) => {
              if (canAim) {
                e.currentTarget.setPointerCapture(e.pointerId);
                point(e);
              }
            }}
            onPointerMove={(e) => {
              if (e.currentTarget.hasPointerCapture(e.pointerId)) point(e);
            }}
          >
            <defs>
              <radialGradient id="globe" cx=".26" cy=".17" r=".84">
                <stop stopColor="#adeaff" />
                <stop offset=".28" stopColor="#6078fe" />
                <stop offset=".65" stopColor="#362485" />
                <stop offset=".9" stopColor="#161439" />
                <stop offset="1" stopColor="#6151d7" />
              </radialGradient>
              <radialGradient id="well">
                <stop stopColor="#6636ff" stopOpacity=".8" />
                <stop offset="1" stopColor="#5736f9" stopOpacity="0" />
              </radialGradient>
              <pattern
                id="mesh"
                width="45"
                height="45"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 45V0H45"
                  stroke="#b8ceff"
                  fill="none"
                  opacity=".1"
                />
              </pattern>
            </defs>
            <g
              ref={board}
              data-tick={tick}
              transform={portrait ? "translate(0 900) rotate(-90)" : undefined}
            >
              <rect width="900" height="560" fill="url(#mesh)" />
              {dots.map((d) => (
                <circle key={d.x} {...d} fill="white" opacity=".48" />
              ))}
              {field.planets.map((p, i) => (
                <g
                  key={p.x}
                  transform={shift(p)}
                  style={{ filter: "hue-rotate(" + i * 92 + "deg)" }}
                >
                  <circle r={p.radius * 3.8} fill="url(#well)" />
                  <circle
                    r={p.radius * 2.1}
                    stroke="#958bfa"
                    strokeDasharray="2 9"
                    fill="none"
                  />
                  <ellipse
                    rx={p.radius * 1.65}
                    ry={p.radius * 0.39}
                    transform="rotate(-28)"
                    stroke="#b1adff"
                    fill="none"
                    strokeWidth="3"
                    opacity=".65"
                  />
                  <circle
                    r={p.radius}
                    fill="url(#globe)"
                    stroke="#b2ceff"
                    strokeWidth="2"
                  />
                  <path
                    transform={"rotate(-28) scale(" + p.radius + ")"}
                    d="M-1.65 0 A1.65 .39 0 0 0 1.65 0"
                    fill="none"
                    stroke="#ddd7ff"
                    strokeWidth=".055"
                  />
                </g>
              ))}
              <g
                transform={shift(field.gate)}
                stroke="#53f7bc"
                fill="#38ffc126"
                strokeWidth="4"
              >
                <circle r="36" />
                <circle r="46" strokeDasharray="20 9 4 9" fill="none" />
                <path d="M-10 -13L6 0L-10 13M5 -13L21 0L5 13" fill="none" />
              </g>
              {showGhost && ghost && (
                <g opacity=".55">
                  <polyline
                    points={routeLine}
                    stroke="#ff8ada"
                    strokeWidth="3"
                    strokeDasharray="5 6"
                    fill="none"
                  />
                  <Craft
                    p={ghost.frames[Math.min(tick, ghost.frames.length - 1)]}
                    angle={
                      ghost.frames[Math.min(tick, ghost.frames.length - 1)]
                        .heading
                    }
                  />
                </g>
              )}
              <polyline
                points={line(path)}
                stroke={color}
                strokeWidth="4"
                fill="none"
              />
              {planned && (
                <polyline
                  points={line(preview)}
                  stroke="#94faff"
                  strokeWidth="3"
                  strokeDasharray="5 8"
                  fill="none"
                  opacity=".9"
                />
              )}
              {field.pilots.map((p, i) => (
                <g
                  key={p.x}
                  transform={shift(p) + (portrait ? " rotate(90)" : "")}
                >
                  {frame.mask & (1 << i) ? (
                    <path
                      d="M-10 0L-3 8 14 -10"
                      fill="none"
                      stroke="#70ffd5"
                      strokeWidth="5"
                    />
                  ) : (
                    <>
                      <circle
                        r="29"
                        stroke="#ffce68"
                        strokeWidth="2"
                        strokeDasharray="6 4"
                        fill="#ffb02e27"
                      />
                      <path
                        d="M-15 8L-7 3H7L15 8M-6 5V15M6 5V15"
                        stroke="#ffce68"
                        strokeWidth="7"
                        strokeLinecap="round"
                      />
                      <circle cy="-6" r="13" fill="#fff4ce" />
                      <rect
                        x="-11"
                        y="-12"
                        width="22"
                        height="13"
                        rx="6"
                        fill="#843623"
                      />
                      <path d="M-6 -9H2" stroke="#ffdb7c" strokeWidth="3" />
                    </>
                  )}
                </g>
              ))}
              <Craft p={frame} angle={canAim ? angle : frame.heading} />
            </g>
          </svg>
          {!running && !finished && tick > 0 && canAim && (
            <button className="coast" type="button" onClick={() => fly(true)}>
              Resume current path
            </button>
          )}
          <div className="flightControls">
            <button
              type="button"
              className="primary"
              onClick={finished ? reset : launch}
            >
              {running ? <Pause /> : <Play />}
              {finished
                ? "Retry"
                : running
                  ? "Pause"
                  : tick === 0
                    ? "Launch"
                    : canAim
                      ? "Redirect"
                      : "Resume"}
            </button>
            <button type="button" onClick={reset} aria-label="Reset flight">
              <RotateCcw />
            </button>
            <label>
              Rewind
              <input
                type="range"
                min="0"
                max={history.length ? flight.frames.length - 2 : 0}
                disabled={!history.length || running}
                value={Math.min(tick, flight.frames.length - 2)}
                onChange={(e) => {
                  seek(+e.target.value);
                  notify("");
                  aim(Math.round(flight.frames[+e.target.value].heading));
                }}
              />
            </label>
          </div>
        </div>
        <div className="instruments">
          <div className="tag">
            <Orbit size={17} />{" "}
            {daily
              ? new Date(seed * 86400000).toISOString().slice(0, 10)
              : sectorNames[seed - 1]}
          </div>
          <h3 aria-live="polite">
            {finished
              ? win
                ? "Everyone’s home!"
                : score
                  ? "Partial rescue"
                  : flight.end === "impact"
                    ? "Hull collision"
                    : flight.end === "lost"
                      ? "Off course"
                      : "Time expired"
              : running
                ? "In flight"
                : tick
                  ? "Course correction"
                  : "Bring them home"}
          </h3>
          {finished ? (
            <>
              <div className="finalScore">{score.toLocaleString()} pts</div>
              <p>
                {score
                  ? count +
                    (count === 1 ? " pilot saved." : " pilots saved.") + " Use fewer burns or dock sooner to improve."
                  : "Rewind before the miss, then redirect. A faster ship bends less around a planet."}
              </p>
              {score > 0 && (
                <button type="button" onClick={share}>
                  <Share2 size={16} /> Challenge a friend
                </button>
              )}
              {win && (
                <a
                  href={
                    "#rescue/" + (daily ? 1 : seed === 12 ? today : seed + 1)
                  }
                  className="primary"
                >
                  Next rescue <SkipForward size={16} />
                </a>
              )}
            </>
          ) : (
            <p>
              Aim through the gold pilots and into the green gate. Drag anywhere
              on the map to steer the dotted path. Pause to change direction
              twice.
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
          {rival && (
            <p className="rival">
              Rival · {rival.score} pts{" "}
              {finished &&
                (score > rival.score
                  ? " · You won!"
                  : score === rival.score
                    ? " · Tied"
                    : " · Try again")}
            </p>
          )}
          <fieldset disabled={!canAim}>
            <label>
              Heading · {angle}°
              <input
                type="range"
                min="-180"
                max="180"
                value={angle}
                onChange={(e) => aim(+e.target.value)}
              />
            </label>
            <label>
              Thrust · {power}
              <input
                type="range"
                min="18"
                max="44"
                value={power}
                onChange={(e) => boost(+e.target.value)}
              />
            </label>
          </fieldset>
          <label className="row">
            <input
              type="checkbox"
              checked={slow}
              onChange={(e) => slowDown(e.target.checked)}
            />{" "}
            Slow motion
          </label>
          {ghost && (
            <label className="row">
              <input
                type="checkbox"
                checked={showGhost}
                onChange={(e) => toggle(e.target.checked)}
              />{" "}
              Race {rival ? "challenger" : "personal best"}
            </label>
          )}
          <details>
            <summary>Flight school</summary>
            <p>
              Planets pull harder up close. Try aiming beside one to curve
              around it. This simplified 2D model ignores drag. Every pilot is
              worth 1,000 points on docking. Each unused burn adds 250 and
              faster finishes earn up to 600.
            </p>
            <button
              type="button"
              disabled={running}
              onClick={() => {
                reset();
                aim(solution[1]);
                boost(solution[2]);
              }}
            >
              Set a guided route
            </button>
          </details>
          <small>
            Records stay on this device. A new daily route arrives at midnight
            UTC.
          </small>
        </div>
      </div>
    </section>
  );
}
