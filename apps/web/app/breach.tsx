import { useCallback, useEffect, useRef, useState } from "react";
import type { Sheet } from "./lens-data";

export const cases = [
  [
    "Revenue blackout",
    "CEO · Our checkout graph just collapsed. Get total sales for each day. Return day and total, in day order.",
    "day,platform,sales\n1,Web,600\n1,App,400\n2,App,80\n2,Web,600",
    "SELECT day,SUM(sales) FROM data GROUP BY day ORDER BY day",
    "Sales are down 32%. Web is flat. The app lost 320.",
  ],
  [
    "Ghost orders",
    "Risk · A customer placed 500 orders. Find every customer with at least 500 orders in total. Return customer and total.",
    "customer,orders\nMira,12\nBot7,270\nKai,18\nBot7,230",
    "SELECT customer,SUM(orders) FROM data GROUP BY customer HAVING SUM(orders)>=500",
    "Bot7 triggered our rate limit. Investigate before blocking a real customer.",
  ],
  [
    "Vanity metrics",
    "Marketing · Which campaigns spent more than they brought in? Return just their names alphabetically.",
    "campaign,spend,revenue\nPulse,90,70\nOrbit,45,90\nEcho,60,40",
    "SELECT campaign FROM data WHERE spend>revenue ORDER BY campaign",
    "Echo and Pulse lost 40 combined. Ad clicks alone hid the loss.",
  ],
  [
    "Missing stock",
    "Ops · Find the warehouse with the biggest shortage. Return warehouse and the difference between expected and actual.",
    "warehouse,expected,actual\nNorth,120,113\nSouth,410,340\nEast,95,107",
    "SELECT warehouse, expected-actual FROM data ORDER BY expected-actual DESC LIMIT 1",
    "South is short 70 units. Check its transfer records first.",
  ],
  [
    "Board meeting",
    "CFO · Report one net profit figure across all teams. Subtract both costs and refunds from revenue.",
    "team,revenue,costs,refunds\nWeb,600,320,20\nApp,80,100,35\nStores,450,300,40",
    "SELECT SUM(revenue-costs-refunds) FROM data",
    "Profit is 315. The app division is losing money. Your briefing is ready.",
  ],
];
function shuffle(values: number[]) {
  const pool = values.slice();
  for (let j = pool.length - 1; j > 0; j--) {
    const i = Math.floor(Math.random() * (j + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool;
}
// Use scaled integers so the same decimal tiles always give the same sum.
const decimalPlaces = 324;
function exact(value: number) {
  const [coefficient, exponent = "0"] = String(value).split("e");
  const [whole, fraction = ""] = coefficient.split(".");
  return (
    BigInt(whole + fraction) *
    10n ** BigInt(decimalPlaces + Number(exponent) - fraction.length)
  );
}

function sumTiles(values: number[]) {
  return values.reduce((sum, value) => sum + exact(value), 0n);
}

function display(value: bigint) {
  const digits = (value < 0n ? -value : value)
    .toString()
    .padStart(decimalPlaces + 1, "0");
  const whole = digits.slice(0, -decimalPlaces);
  const fraction = digits.slice(-decimalPlaces).replace(/0+$/, "");
  return (value < 0n ? "-" : "") + whole + (fraction ? "." + fraction : "");
}
export default function Breach({ sheet, col }: { sheet: Sheet; col: number }) {
  const values = sheet.rows
    .map((r) => r[col])
    .filter((x): x is number => typeof x === "number" && Number.isFinite(x))
    .slice(0, 40);
  const [tiles, deal] = useState<number[]>([]),
    [links, wire] = useState<number[]>([]),
    [wave, level] = useState(1),
    [target, setTarget] = useState(0n),
    [phase, status] = useState("ready"),
    [time, clock] = useState(45),
    [timed, timer] = useState(true),
    [mistakes, miss] = useState(0);
  const deadline = useRef(0);
  const remaining = useCallback(
    () => Math.max(0, Math.ceil((deadline.current - Date.now()) / 1000)),
    [],
  );
  const lost = timed && time === 0;
  function round(w: number) {
    const deck = shuffle(values).slice(0, 12);
    setTarget(sumTiles(deck.slice(0, Math.min(w + 1, deck.length))));
    deal(shuffle(deck));
    wire([]);
    level(w);
    status("play");
  }
  useEffect(() => {
    if ((phase !== "play" && phase !== "open") || !timed || lost) return;
    const id = setInterval(() => clock(remaining()), 100);
    return () => clearInterval(id);
  }, [phase, timed, lost, remaining]);
  const size = Math.min(wave + 1, tiles.length);
  const sum = sumTiles(links.map((j) => tiles[j]));
  function tap(i: number) {
    if (timed && !remaining()) {
      clock(0);
      return;
    }
    if (links.includes(i)) {
      wire(links.filter((j) => j !== i));
      return;
    }
    const next = [...links, i];
    wire(next);
    if (next.length === size) {
      if (sumTiles(next.map((j) => tiles[j])) === target) {
        if (timed) clock(remaining());
        status(wave === 3 ? "won" : "open");
      } else {
        miss((m) => m + 1);
        deadline.current -= 3000;
        if (timed) clock(remaining());
        wire([]);
      }
    }
  }
  if (values.length < 3)
    return (
      <p>Choose a field with at least three numbers to power the vault.</p>
    );
  return (
    <div className="breach">
      <div className="tag">Vault breach　/　{sheet.cols[col]}</div>
      {phase === "ready" || lost || phase === "won" ? (
        <>
          <h3>
            {lost
              ? "Lockdown"
              : phase === "won"
                ? "Vault cracked!"
                : "Steal back the ledger"}
          </h3>
          <p>
            {phase === "won"
              ? mistakes +
                " misses · " +
                (timed ? time + " seconds left" : "Practice complete")
              : "Link numbers from your column to hit the exact total. Three locks. The speed-run clock keeps counting between locks. Each miss costs 3 seconds. Tap a lit number to undo."}
          </p>
          <button
            type="button"
            aria-pressed={timed}
            onClick={() => {
              timer(!timed);
              status("ready");
              clock(45);
            }}
          >
            {timed ? "45s speed run" : "Untimed practice"}
          </button>
          <button
            type="button"
            className="primary"
            onClick={() => {
              deadline.current = Date.now() + 45000;
              clock(45);
              miss(0);
              round(1);
            }}
          >
            Start breach
          </button>
        </>
      ) : (
        <>
          <h3 aria-live="polite">
            Lock {wave}/3 ·{" "}
            {phase === "open"
              ? "Unlocked"
              : display(sum) + " → " + display(target)}
          </h3>
          <p>
            Link {size} tiles · {timed ? time + "s · " : ""}
            {mistakes} misses
          </p>
          <div className="nodes">
            <svg
              aria-hidden="true"
              viewBox="0 0 400 300"
              preserveAspectRatio="none"
            >
              <polyline
                fill="none"
                stroke="#5affea"
                strokeWidth="4"
                points={links
                  .map((i) =>
                    [50 + (i % 4) * 100, 50 + Math.floor(i / 4) * 100].join(
                      ",",
                    ),
                  )
                  .join(" ")}
              />
            </svg>
            {tiles.map((n, i) => (
              <button
                key={[wave, i].join("-")}
                type="button"
                disabled={phase === "open"}
                aria-pressed={links.includes(i)}
                onClick={() => tap(i)}
              >
                {n}
              </button>
            ))}
          </div>
          {phase === "open" && (
            <button
              type="button"
              className="primary"
              onClick={() => {
                if (timed && !remaining()) clock(0);
                else round(wave + 1);
              }}
            >
              Open next lock
            </button>
          )}
        </>
      )}
    </div>
  );
}
