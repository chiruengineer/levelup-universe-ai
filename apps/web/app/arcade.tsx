import { useEffectEvent, useEffect, useRef, useState } from "react";
import { Rocket, TrendingUp, Wallet, Boxes } from "lucide-react";
import { api, type User } from "./shared";

type Flight = { height: number; world: string; limit: number; g: number };
type Market = { goal: number; days: { demand: number; cost: number }[] };
type Result = {
  correct: boolean;
  award: number;
  user: User | null;
  speed: number;
  late: boolean;
  history: { cash: number; inventory: number; sold: number }[];
};
type Props = {
  id: string;
  user: User | null;
  update: (u: User | null) => void;
};
type Order = { price: number; stock: number; ads: number };
export default function Arcade({ id, user, update }: Props) {
  const flight = id === "gravity";
  const game = flight ? "flight" : "venture";
  const [stage, choose] = useState(
    () =>
      Array.from({ length: 12 }, (_, i) => i + 1).find(
        (n) => !user?.arcade.includes(game + "/" + n),
      ) || 1,
  );
  const [config, load] = useState<{ flight: Flight; venture: Market }>();
  const [result, set] = useState<Result>(),
    [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [round, reset] = useState(0);
  useEffect(() => {
    let current = true;
    api("arcade/" + stage)
      .then((c) => {
        if (current) load(c);
      })
      .catch(() => {
        if (current) fail("Could not load this stage. Try again.");
      });
    return () => {
      current = false;
    };
  }, [stage]);
  function restart(n: number) {
    if (stage !== n || !config) load(undefined);
    set(undefined);
    fail("");
    reset((r) => r + 1);
    choose(n);
  }
  async function send(data: object) {
    wait(true);
    fail("");
    try {
      const r: Result = await api("arcade", { game, stage, ...data });
      set(r);
      update(r.user);
      return true;
    } catch (e) {
      fail((e as Error).message);
      return false;
    } finally {
      wait(false);
    }
  }
  const finished = result && (flight || result.history.length === 5);
  return (
    <section className="arcade">
      <div className="row justify-between wrap">
        <div>
          <div className="tag">Arcade　/　First clear +30 XP</div>
          <h2>{flight ? "Last burn" : "Market rush"}</h2>
        </div>
        <select
          className="stage"
          aria-label="Stage"
          disabled={busy}
          value={stage}
          onChange={(e) => restart(+e.target.value)}
        >
          {Array.from({ length: 12 }, (_, i) => (
            <option key={String(i + 1)} value={i + 1}>
              Stage {i + 1} / 12{" "}
              {user?.arcade.includes(game + "/" + (i + 1)) ? "✓" : ""}
            </option>
          ))}
        </select>
      </div>
      {config &&
        (flight ? (
          <Landing
            key={round}
            cfg={config.flight}
            send={send}
            result={result}
            busy={busy}
          />
        ) : (
          <Factory
            key={round}
            cfg={config.venture}
            send={send}
            result={result}
            disabled={busy || !!finished}
          />
        ))}
      {finished && result && (
        <div role="status" className={result.correct ? "reward" : "response"}>
          {result.correct
            ? result.award
              ? "Stage cleared · +30 XP"
              : user
                ? "Stage cleared · Already credited"
                : "Practice clear · Sign in for XP"
            : flight
              ? result.late
                ? "Impact before burn. Fire sooner."
                : "Too much altitude left. Brake closer to the surface."
              : "Below target. Try reducing leftover stock."}
          {result.correct && stage < 12 && (
            <button type="button" onClick={() => restart(stage + 1)}>
              Next stage →
            </button>
          )}
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <button
        type="button"
        className="mt-4"
        disabled={busy}
        onClick={() => {
          if (!config) location.reload();
          else restart(stage);
        }}
      >
        Restart stage
      </button>
    </section>
  );
}
type Send = (data: object) => Promise<boolean>;
function Landing({
  cfg,
  send,
  result,
  busy,
}: {
  cfg: Flight;
  busy: boolean;
  send: Send;
  result?: Result;
}) {
  const [running, run] = useState(false),
    [elapsed, tick] = useState(0),
    [manual, plan] = useState(false),
    [fired, fire] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      plan(true);
  }, []);
  const start = useRef(0),
    sent = useRef(false);
  const duration = Math.sqrt((2 * cfg.height) / cfg.g);
  const maxMs = Math.ceil(duration * 1000);
  const safe = Math.sqrt(
    (2 * (cfg.height - cfg.limit ** 2 / (2 * cfg.g))) / cfg.g,
  );
  const ratio = Math.min(1, (elapsed / 1000 / duration) ** 2);
  function brake(ms: number) {
    if (sent.current) return;
    sent.current = true;
    run(false);
    fire(true);
    const burn = Math.min(maxMs, Math.max(0, ms));
    tick(burn);
    void send({ burn });
  }
  const missed = useEffectEvent(() => brake(maxMs));
  useEffect(() => {
    if (!running) return;
    let frame = 0;
    function animate(now: number) {
      const ms = Math.max(0, Math.round(now - start.current));
      if (ms >= maxMs) {
        missed();
        return;
      }
      tick(ms);
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, [running, maxMs]);
  return (
    <div className="workbench">
      <div className="console">
        <div className={"descent sky " + cfg.world}>
          <span>
            {cfg.world} · {cfg.height} m
          </span>
          <div className="flight">
            <div className="ship" style={{ top: 100 * ratio + "%" }}>
              <Rocket size={29} />
            </div>
          </div>
          <div className="altitude">
            {(cfg.height * (1 - ratio)).toFixed(1)} m left
          </div>
          <div
            className="safeZone"
            style={{ height: 0.84 * (1 - (safe / duration) ** 2) * 100 + "%" }}
          />
        </div>
        <div className="meter">
          <div style={{ left: (100 * safe) / duration + "%" }} />
          <b style={{ left: Math.min(100, elapsed / 10 / duration) + "%" }} />
        </div>
        <div className="row justify-between">
          <b>{(elapsed / 1000).toFixed(2)} s</b>
          <small>Impact at {duration.toFixed(2)} s</small>
        </div>
        {!running && !fired && (
          <label className="row">
            <input
              className="manual"
              type="checkbox"
              checked={manual}
              onChange={(e) => {
                plan(e.target.checked);
                tick(0);
              }}
            />{" "}
            Plan burn without a timer
          </label>
        )}
        {manual && !fired && (
          <label>
            Burn time · {elapsed} ms
            <input
              type="range"
              min={0}
              max={maxMs}
              value={elapsed}
              onChange={(e) => tick(+e.target.value)}
            />
          </label>
        )}
        {!fired ? (
          <button
            className="primary mt-5"
            type="button"
            onClick={() => {
              if (manual) brake(elapsed);
              else if (running)
                brake(Math.round(performance.now() - start.current));
              else {
                start.current = performance.now();
                run(true);
              }
            }}
          >
            {manual || running ? "Fire brake" : "Start descent"}
          </button>
        ) : result ? (
          <h2>
            {result.late ? "Missed burn" : result.speed + " m/s touchdown"}
          </h2>
        ) : busy ? (
          <p role="status">Checking the burn…</p>
        ) : (
          <button type="button" onClick={() => void send({ burn: elapsed })}>
            Retry score
          </button>
        )}
      </div>
      <section className="console">
        <h3>Land at or below {cfg.limit} m/s</h3>
        <p>
          One pulse cancels all downward speed. Gravity takes over again. Fire
          in the green window before impact.
        </p>
        <p>
          g = {cfg.g} m/s² · No drag. After braking, impact speed is √(2g ×
          height left).
        </p>
      </section>
    </div>
  );
}
function Factory({
  cfg,
  send,
  result,
  disabled,
}: {
  cfg: Market;
  send: Send;
  result?: Result;
  disabled: boolean;
}) {
  const [turns, save] = useState<Order[]>([]),
    [order, change] = useState<Order>({ price: 20, stock: 30, ads: 0 });
  const last = result?.history.at(-1);
  const cash = last?.cash ?? 500,
    inventory = last?.inventory ?? 0;
  const day = cfg.days[Math.min(4, turns.length)];
  const spend = day.cost * order.stock + order.ads;
  const demand = Math.max(
    0,
    day.demand - 3 * order.price + Math.floor(order.ads / 5),
  );
  const sold = Math.min(inventory + order.stock, demand);
  const projected = cash - spend + sold * order.price;
  return (
    <div className="workbench">
      <section className="console">
        <div className="row justify-between">
          <b className="row">
            <Wallet /> ${cash}
          </b>
          <b className="row">
            <Boxes /> {inventory} left
          </b>
        </div>
        <div className="storefront" aria-hidden="true">
          {Array.from({ length: 14 }, (_, i) => 21 + ((i * 17) % 55)).map(
            (height, i) => (
              <i
                key={height}
                style={{
                  height: height + "%",
                  opacity: i < Math.round(sold / 4) ? 1 : 0.45,
                }}
              />
            ),
          )}
        </div>
        <div className="marketChart">
          {cfg.days.map((d, i) => {
            const record = result?.history[i];
            const predicted = i === turns.length && spend <= cash;
            const amount = record?.cash ?? (predicted ? projected : 0);
            return (
              <div
                className={predicted ? "forecast" : ""}
                key={"day" + d.demand}
              >
                <small>{record || predicted ? "$" + amount : "—"}</small>
                <div
                  style={{
                    height: Math.min(85, (amount / cfg.goal) * 70) + "%",
                  }}
                />
                <small>D{i + 1}</small>
              </div>
            );
          })}
        </div>
        {turns.length < 5 && (
          <small className="forecastLabel">
            Violet bar · Today’s projected cash
          </small>
        )}
        <h3>Finish day five with ${cfg.goal}</h3>
        <p>
          Stock carries over. Unsold stock has no cash value at the finish. Each
          dollar of price costs three sales. Every $5 in ads adds one buyer.
        </p>
      </section>
      <section className="console">
        {turns.length === 5 ? (
          <>
            <TrendingUp />
            <h2>${cash} final cash</h2>
            <p>
              {inventory} left unsold · ${cfg.goal} target
            </p>
          </>
        ) : (
          <fieldset disabled={disabled}>
            <div className="tag">
              Day {turns.length + 1} · {day.demand} buyers · ${day.cost} per
              unit
            </div>
            {(["stock", "price", "ads"] as const).map((k) => (
              <label key={k}>
                {k === "stock"
                  ? "Order units"
                  : k === "price"
                    ? "Sale price ($)"
                    : "Ad spend ($)"}{" "}
                · {order[k]}
                <input
                  type="range"
                  value={order[k]}
                  min={k === "price" ? 5 : 0}
                  max={k === "price" ? 40 : k === "stock" ? 80 : 100}
                  step={k === "ads" ? 5 : 1}
                  onChange={(e) => change({ ...order, [k]: +e.target.value })}
                />
              </label>
            ))}
            <p>
              {demand} buyers · {sold} projected sales · ${spend} due
              <br />
              {cash < spend
                ? "Reduce spending to fit your budget."
                : "Projected cash $" + (cash - spend + sold * order.price)}
            </p>
            <button
              className="primary"
              disabled={spend > cash}
              type="button"
              onClick={async () => {
                const next = [...turns, order];
                if (await send({ turns: next })) save(next);
              }}
            >
              Close day {turns.length + 1} →
            </button>
          </fieldset>
        )}
      </section>
    </div>
  );
}
