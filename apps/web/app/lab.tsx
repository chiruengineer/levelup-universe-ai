import { useState, useEffect } from "react";
import { api, labs, type User } from "./shared";
const gravity = { Earth: 9.81, Moon: 1.62, Mars: 3.71, Jupiter: 24.79 };
function Range({
  name,
  value,
  max,
  min = 1,
  set,
}: {
  name: string;
  value: number;
  max: number;
  min?: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {name} · {value}
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export type Data = { columns: string[]; rows: (number | string | null)[][] };
export function Table({ data }: { data: Data }) {
  return (
    <div className="overflow-auto">
      <table>
        <thead>
          <tr>
            {data.columns.map((c, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: static result cells can repeat and have no state
              <th key={c + i}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: static result cells can repeat and have no state
            <tr key={JSON.stringify(row) + i}>
              {row.map((c, j) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: static result cells can repeat and have no state
                <td key={data.columns[j] + j}>{c ?? "NULL"}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!data.rows.length && "No matching rows"}
    </div>
  );
}
const tasks = [
  "SELECT all columns from customers.",
  "Return only total from orders WHERE total is at least 30.",
  "Return customer_id and SUM(total) from orders. GROUP BY customer_id.",
  "JOIN customers to orders ON customers.id = orders.customer_id. Return name and SUM(total) grouped by name.",
];
export default function Lab({
  id,
  user,
  update,
}: {
  id: string;
  user: User | null;
  update: (u: User | null) => void;
}) {
  const [height, H] = useState(20),
    [planet, P] = useState<keyof typeof gravity>("Earth"),
    [t, T] = useState(0),
    [run, R] = useState(false);
  const [price, B] = useState(20),
    [cost, C] = useState(10),
    [marketing, M] = useState(0);
  const [step, S] = useState(0),
    [answer, A] = useState(id === "sql" ? "SELECT name FROM customers" : ""),
    [feedback, F] = useState(""),
    [data, D] = useState<Data>(),
    [busy, W] = useState(false);
  const g = gravity[planet],
    duration = Math.sqrt((2 * height) / g);
  const units = Math.max(0, 200 - 4 * price + Math.floor(marketing / 10)),
    sales = price * units,
    expenses = cost * units + marketing;
  const lab = labs.find((l) => l.id === id)!;
  useEffect(() => {
    if (!run) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      T(duration);
      R(false);
      return;
    }
    const start = performance.now();
    function frame(now: number) {
      const time = Math.min(duration, Math.max(0, (now - start) / 1000));
      T(time);
      if (time < duration) frameId = requestAnimationFrame(frame);
      else R(false);
    }
    let frameId = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(frameId);
  }, [run, duration]);
  function clear() {
    R(false);
    T(0);
    F("");
    D(undefined);
    if (id !== "sql") A("");
  }
  return (
    <>
      <div className="tag mt-7">{lab.subject} · Curated lab</div>
      <h2>{lab.title}</h2>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          W(true);
          F("");
          D(undefined);
          try {
            const r = await api("check", {
              lab: id,
              answer,
              height,
              planet,
              price,
              cost,
              marketing,
              step,
            });
            update(r.user);
            if (user && !r.user) {
              F("Your session expired. Log in and resubmit to save XP.");
              return;
            }
            if (r.rows) D(r);
            F(
              !r.correct
                ? id === "sql"
                  ? "Compare your columns and rows with the mission."
                  : id === "gravity"
                    ? "Try √(2h/g). Check the units."
                    : "Check your cost, profit target and answer."
                : id === "sql" && step < 3
                  ? "Correct! Select the next mission."
                  : r.award
                    ? "Correct! +50 XP"
                    : r.user
                      ? "Correct! Already mastered."
                      : "Correct! Sign up and replay to save XP.",
            );
          } catch (e) {
            F((e as Error).message);
          } finally {
            W(false);
          }
        }}
      >
        <fieldset disabled={busy} onChange={() => F("")}>
          <div className="labgrid">
            {id === "gravity" ? (
              <>
                <section className="panel">
                  <div className={"sky " + planet}>
                    <span>
                      {planet} · {height} m
                    </span>
                    <div className="flight">
                      <i style={{ top: 100 * (t / duration) ** 2 + "%" }} />
                    </div>
                    <div className="altitude">
                      {Math.max(0, height - (g * t * t) / 2).toFixed(1)} m left
                    </div>
                  </div>
                  <div className="row justify-between mt-4 readings">
                    <b>{t.toFixed(2)} s</b>
                    <b>{(t * g).toFixed(2)} m/s ↓</b>
                    <button
                      disabled={run}
                      type="button"
                      onClick={() => {
                        T(0);
                        R(true);
                      }}
                    >
                      Drop
                    </button>
                  </div>
                </section>
                <section className="panel">
                  <h3>Predict the landing</h3>
                  <p>
                    From rest in a vacuum with constant gravity, distance =
                    ½gt². Compare the same height on different worlds.
                  </p>
                  <label>
                    World · g = {g} m/s²
                    <select
                      value={planet}
                      onChange={(e) => {
                        clear();
                        P(e.target.value as keyof typeof gravity);
                      }}
                    >
                      {Object.keys(gravity).map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </label>
                  <Range
                    name="Height (m)"
                    value={height}
                    max={100}
                    set={(n) => {
                      clear();
                      H(n);
                    }}
                  />
                  <label>
                    Flight time (seconds, nearest tenth)
                    <input
                      required
                      type="number"
                      step="any"
                      min="0"
                      value={answer}
                      onChange={(e) => A(e.target.value)}
                    />
                  </label>
                </section>
              </>
            ) : id === "business" ? (
              <>
                <section className="panel">
                  <h3>{units} units sold</h3>
                  {["Revenue", "Expenses", "Profit"].map((n, i) => {
                    const v = [sales, expenses, sales - expenses][i];
                    return (
                      <div key={n} className="mt-7">
                        {n} · ${v}
                        <div
                          className="bar"
                          style={{
                            width:
                              (100 * Math.abs(v)) /
                                Math.max(1, sales, expenses) +
                              "%",
                            background:
                              v < 0
                                ? "#ff8096"
                                : i === 1
                                  ? "#a792ff"
                                  : "#42dbcf",
                          }}
                        />
                      </div>
                    );
                  })}
                  <p>
                    Fictional demand starts at 200 units. Each dollar of price
                    loses four sales. Every $10 of marketing adds one. Demand
                    stops at zero.
                  </p>
                </section>
                <section className="panel">
                  <h3>Make $1,700 or more</h3>
                  <p>
                    Keep cost at $10. Balance volume against margin, then
                    subtract marketing.
                  </p>
                  <Range
                    name="Unit price ($)"
                    max={60}
                    value={price}
                    set={(n) => {
                      A("");
                      B(n);
                    }}
                  />
                  <Range
                    name="Unit cost ($)"
                    max={30}
                    value={cost}
                    set={(n) => {
                      A("");
                      C(n);
                    }}
                  />
                  <Range
                    name="Marketing ($)"
                    min={0}
                    max={500}
                    value={marketing}
                    set={(n) => {
                      A("");
                      M(n);
                    }}
                  />
                  <label>
                    Enter your profit ($)
                    <input
                      required
                      type="number"
                      value={answer}
                      onChange={(e) => A(e.target.value)}
                    />
                  </label>
                </section>
              </>
            ) : (
              <>
                <section className="panel">
                  <h3>customers</h3>
                  <Table
                    data={{
                      columns: ["id", "name"],
                      rows: [
                        [1, "Ada"],
                        [2, "Kai"],
                        [3, "Luz"],
                      ],
                    }}
                  />
                  <p>customers.id → orders.customer_id</p>
                  <h3>orders</h3>
                  <Table
                    data={{
                      columns: ["customer_id", "total"],
                      rows: [
                        [1, 30],
                        [2, 45],
                        [1, 25],
                        [3, 10],
                      ],
                    }}
                  />
                </section>
                <section className="panel">
                  <label>
                    Mission
                    <select
                      value={step}
                      onChange={(e) => {
                        S(+e.target.value);
                        clear();
                      }}
                    >
                      {["SELECT", "WHERE", "GROUP BY", "JOIN · 50 XP"].map(
                        (x, i) => (
                          <option key={x} value={i}>
                            {i + 1}. {x}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                  <p>{tasks[step]}</p>
                  <textarea
                    aria-label="SQL query"
                    required
                    maxLength={1200}
                    rows={5}
                    value={answer}
                    onChange={(e) => {
                      A(e.target.value);
                      D(undefined);
                    }}
                  />
                  {data && (
                    <>
                      <h4>Query result · {data.rows.length} rows</h4>
                      <Table data={data} />
                    </>
                  )}
                  {feedback.startsWith("Correct!") && step < 3 && (
                    <button
                      type="button"
                      className="mt-4"
                      onClick={() => {
                        clear();
                        S(step + 1);
                      }}
                    >
                      Next mission →
                    </button>
                  )}
                </section>
              </>
            )}
          </div>
          <div className="row wrap actions">
            <button type="submit" className="primary">
              {id === "sql" ? "Run query" : "Check answer"}
            </button>
            <button
              type="button"
              onClick={() => {
                clear();
                H(20);
                P("Earth");
                B(20);
                C(10);
                M(0);
                S(0);
                A(id === "sql" ? "SELECT name FROM customers" : "");
              }}
            >
              Reset
            </button>
            <span role="status">{feedback}</span>
          </div>
          <p>
            {user?.done.includes(id)
              ? "Mastered · 50 XP"
              : user
                ? id === "sql" && step < 3
                  ? "Practice mission · Complete JOIN to earn 50 XP"
                  : "First clear · 50 XP"
                : "Guest mode · Play freely, sign in to earn XP."}
          </p>
        </fieldset>
      </form>
    </>
  );
}
