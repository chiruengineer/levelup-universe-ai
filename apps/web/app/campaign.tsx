import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Database,
  Lightbulb,
  Play,
  RotateCcw,
  Terminal,
  Trophy,
} from "lucide-react";
import { api, type User } from "./shared";
import { Table, type Data } from "./lab";

type Mission = {
  number: number;
  title: string;
  prompt: string;
  world: string;
  tiers: string[];
  tierName: string;
  hint: string;
  tables: Record<string, Data>;
  target: Data;
  ordered: boolean;
  xp: number;
  methods: string[];
};
type Outcome = Data & {
  correct: boolean;
  award: number;
  method: string;
  reason: string;
  user: User | null;
};
type Props = {
  number: number;
  user: User | null;
  update: (u: User | null) => void;
};

const range = Array.from({ length: 10 }, (_, i) => i);
const padded = (n: number) => String(n).padStart(3, "0");
export function nextMission(user: User | null) {
  const won = new Set(user?.clears);
  let n = 1;
  while (n < 1000 && won.has(n)) n++;
  return n;
}
export function Expedition({ user }: { user: User | null }) {
  const count = user?.clears.length || 0;
  return (
    <a className="expedition" href={"#sql/" + nextMission(user)}>
      <div>
        <div className="tag">SQL campaign　/　1,000 missions</div>
        <h2>Beyond the query</h2>
        <p>
          Navigate ten worlds. Decode trade routes, track missing cargo and rank
          the fleets.
        </p>
        <span className="primary">
          {count ? "Resume" : "Start"} mission {padded(nextMission(user))}
          <ArrowRight size={17} />
        </span>
      </div>
      <div className="radar">
        <span>
          {count}
          <small>cleared</small>
        </span>
      </div>
    </a>
  );
}

export default function Campaign(props: Props) {
  const [mission, load] = useState<Mission>(),
    [error, fail] = useState(false);
  useEffect(() => {
    let current = true;
    api("campaign/" + props.number)
      .then((data) => {
        if (current) load(data);
      })
      .catch(() => {
        if (current) fail(true);
      });
    return () => {
      current = false;
    };
  }, [props.number]);
  if (error)
    return (
      <p role="alert">
        Mission unavailable.{" "}
        <button type="button" onClick={() => location.reload()}>
          Retry
        </button>
      </p>
    );
  if (!mission) return <p role="status">Loading mission {props.number}…</p>;
  return <Console mission={mission} {...props} />;
}
function Console({
  mission: m,
  user,
  update,
  number: n,
}: Props & { mission: Mission }) {
  const [sql, write] = useState(""),
    [busy, wait] = useState(false),
    [result, show] = useState<Outcome>(),
    [error, fail] = useState(""),
    [methods, collect] = useState(m.methods);
  const [tab, open] = useState(
    Object.keys(m.tables).find((t) => m.prompt.includes(t)) ||
      Object.keys(m.tables)[0],
  );
  const [hint, reveal] = useState(false);
  const editor = useRef<HTMLTextAreaElement>(null);
  const chapter = Math.floor((n - 1) / 100),
    system = Math.floor((n - 1) / 10),
    base = system * 10;
  const [practice, remember] = useState<number[]>([]);
  useEffect(() => {
    try {
      const list = JSON.parse(sessionStorage.getItem("practice") || "[]");
      if (Array.isArray(list)) remember(list);
    } catch {}
  }, []);
  const solved = new Set(user?.clears ?? practice);
  if (result?.correct) solved.add(n);
  const source =
    tab === "Target" ? m.target : tab === "Output" ? result : m.tables[tab];
  function edit(value: string) {
    write(value);
    show(undefined);
    fail("");
    if (tab === "Output") open("Target");
  }
  function insert(word: string) {
    const el = editor.current;
    if (!el) return;
    const a = el.selectionStart,
      b = el.selectionEnd;
    const add = (a && !/\s$/.test(sql.slice(0, a)) ? " " : "") + word + " ";
    if (sql.length + add.length - (b - a) > 1200) return;
    edit(sql.slice(0, a) + add + sql.slice(b));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(a + add.length, a + add.length);
    });
  }
  async function run() {
    if (!sql.trim() || busy) return;
    wait(true);
    fail("");
    try {
      const r: Outcome = await api("campaign", { number: n, sql });
      show(r);
      if (r.correct && !r.user) {
        const won = Array.from(new Set([...practice, n]));
        remember(won);
        try {
          sessionStorage.setItem("practice", JSON.stringify(won));
        } catch {}
      }
      open("Output");
      update(r.user);
      if (r.correct && r.user && r.method !== "Direct")
        collect([...new Set([...methods, r.method])]);
    } catch (e) {
      fail((e as Error).message);
      show(undefined);
      if (tab === "Output") open("Target");
    } finally {
      wait(false);
    }
  }
  const unlocked =
    result?.user &&
    user &&
    result.user.level > Math.floor((result.user.xp - result.award) / 100) + 1;
  return (
    <section className="mission">
      <div className="routeMap">
        <div
          className="mapPlanet"
          aria-hidden="true"
          style={{ filter: "hue-rotate(" + (system % 10) * 33 + "deg)" }}
        />
        <div className="row justify-between wrap">
          <div>
            <div className="tag">SQL campaign　/　Tier {chapter + 1} of 10</div>
            <h2>
              {m.world} <span>· {m.tierName}</span>
            </h2>
          </div>
          <div className="routeControls">
            <select
              aria-label="Choose tier"
              value={chapter}
              onChange={(e) =>
                (location.hash = "sql/" + (+e.target.value * 100 + 1))
              }
            >
              {m.tiers.map((t, i) => (
                <option key={t} value={i}>
                  {i + 1}. {t}
                </option>
              ))}
            </select>
            <select
              aria-label="Mission range"
              value={system}
              onChange={(e) =>
                (location.hash = "sql/" + (+e.target.value * 10 + 1))
              }
            >
              {range.map((i) => {
                const j = chapter * 10 + i;
                return (
                  <option key={j} value={j}>
                    {padded(j * 10 + 1)} – {padded(j * 10 + 10)}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
        <div className="pathway">
          {range.map((i) => {
            const no = base + i + 1;
            return (
              <a
                key={no}
                className={solved.has(no) ? "won" : ""}
                href={"#sql/" + no}
                aria-current={no === n ? "step" : undefined}
                aria-label={
                  "Mission " + no + (solved.has(no) ? " cleared" : "")
                }
              >
                {solved.has(no) ? (
                  <Check size={17} />
                ) : i === 9 ? (
                  <Trophy size={17} />
                ) : (
                  no
                )}
              </a>
            );
          })}
        </div>
        <div className="row justify-between">
          <small>
            {user
              ? user.clears.length + " / 1,000 saved"
              : "Guest practice · Sign in to save XP"}
          </small>
          <a className="link" href="#sql/tutorial">
            Quick tutorial →
          </a>
        </div>
      </div>
      <div className="rankStrip">
        <div>
          <b>SQL level {Math.min(101, Math.floor(solved.size / 10) + 1)}</b>
          <small>
            {" "}
            · {user ? "Saved" : "Practice"} · {solved.size} clears
          </small>
        </div>
        <div className="rankSteps" aria-hidden="true">
          {range.map((i) => (
            <span
              key={"tick" + (i + 1)}
              className={
                solved.size === 1000 || i < solved.size % 10 ? "filled" : ""
              }
            />
          ))}
        </div>
        <small>
          {solved.size === 1000
            ? "Campaign complete"
            : 10 - (solved.size % 10) + " to level up"}
        </small>
      </div>
      <div className="brief">
        <div className="tag">
          {n % 10 === 0 ? "Boss mission" : "Mission"} {padded(n)}　/　
          {solved.has(n) ? "Cleared" : "+" + m.xp + " XP"}
        </div>
        <h2>{m.title}</h2>
        <p>{m.prompt}</p>
        <small>
          {m.prompt.toLowerCase().includes("value") &&
            "Value = units × price. "}
          {m.ordered ? "Row order matters." : "Any row order."} Checked against
          three datasets.
        </small>
      </div>
      <div className="workbench">
        <section className="console">
          <div className="row justify-between">
            <b className="row">
              <Terminal size={18} /> SQL editor
            </b>
            <button
              type="button"
              aria-expanded={hint}
              onClick={() => reveal(!hint)}
            >
              <Lightbulb size={15} /> Hint
            </button>
          </div>
          {hint && (
            <p className="hint">
              {m.hint}
              {chapter === 0 && n % 10 === 0 && " SQLite joins text with ||."}
            </p>
          )}
          <div className="tokens">
            {[
              ...new Set([
                "SELECT",
                ...(chapter === 0 ? ["name", "id", ",", "zone"] : []),
                "FROM",
                "WHERE",
                ...Object.keys(m.tables),
                ...(chapter === 8 ? ["OVER", "PARTITION BY", "ORDER BY"] : []),
                ...(chapter > 2
                  ? ["GROUP BY", "JOIN", "ON"]
                  : ["*", "DISTINCT"]),
              ]),
            ].map((word) => (
              <button
                key={word}
                type="button"
                disabled={busy}
                onClick={() => insert(word)}
              >
                {word}
              </button>
            ))}
          </div>
          <textarea
            rows={5}
            disabled={busy}
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            ref={editor}
            maxLength={1200}
            aria-label="SQL query"
            value={sql}
            placeholder="Write SQL or tap the tokens above…"
            onChange={(e) => edit(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                e.preventDefault();
                run();
              }
            }}
          />
          <div className="row wrap">
            <button
              type="button"
              className="primary"
              disabled={!sql.trim() || busy}
              onClick={run}
            >
              <Play size={16} />
              {busy ? "Checking…" : "Run query"}
            </button>
            <button type="button" disabled={busy} onClick={() => edit("")}>
              <RotateCcw size={15} /> Clear
            </button>
          </div>
          <div
            role="status"
            className={result?.correct ? "reward" : "response"}
          >
            {error ||
              (result &&
                (result.correct ? (
                  <>
                    <b>
                      {unlocked ? "Level up! " : ""}
                      {result.method} ·{" "}
                      {result.award
                        ? "+" + result.award + " XP"
                        : result.user
                          ? "Already credited"
                          : "Practice clear"}
                    </b>
                    <a
                      className="primary"
                      href={n < 1000 ? "#sql/" + (n + 1) : "#skills"}
                    >
                      {n === 1000 ? "Skill tree" : "Next mission"}
                      <ArrowRight size={16} />
                    </a>
                    {chapter < 9 && (
                      <a
                        className="link"
                        href={"#sql/" + ((chapter + 1) * 100 + 1)}
                      >
                        Try harder · {m.tiers[chapter + 1]} →
                      </a>
                    )}
                  </>
                ) : (
                  result.reason
                )))}
          </div>
          <details className="bonus">
            <summary>Method bonuses · +5 XP each</summary>
            <p>
              Once per mission for each recognized technique. Try an equivalent
              query using a different approach. One technique is counted per
              solution, in this priority order.
            </p>
            <div className="tokens">
              {["Window", "CTE", "Subquery", "Join", "Aggregate", "Set"].map(
                (x) => (
                  <span className={methods.includes(x) ? "earned" : ""} key={x}>
                    {methods.includes(x) ? "✓ " : ""}
                    {x}
                  </span>
                ),
              )}
            </div>
            <small>
              Direct answers earn base XP. Some tasks suit only a few methods.
            </small>
          </details>
        </section>
        <section className="console dataPane">
          <div className="row">
            <Database size={17} /> Data inspector
          </div>
          <div className="tokens">
            {[
              ...Object.keys(m.tables),
              "Target",
              ...(result ? ["Output"] : []),
            ].map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={tab === key}
                onClick={() => open(key)}
              >
                {key}
              </button>
            ))}
          </div>
          {source && (
            <>
              <small>
                {source.rows.length} rows · {source.columns.length} columns
              </small>
              <Table data={source} />
            </>
          )}
        </section>
      </div>
      <div className="row justify-between mt-5">
        {n > 1 ? (
          <a className="row" href={"#sql/" + (n - 1)}>
            <ChevronLeft />
            Previous
          </a>
        ) : (
          <span />
        )}
        {n < 1000 && (
          <a className="row" href={"#sql/" + (n + 1)}>
            Skip to {n + 1}
            <ChevronRight />
          </a>
        )}
      </div>
    </section>
  );
}
