"use client";
import { useState } from "react";
import { ScanLine, Layers, Play, RotateCcw } from "lucide-react";
import { motion, useDragControls } from "motion/react";
import Capture from "./capture";
import Breach, { cases } from "./breach";
import { sample, parseSheet, advise, query, type Sheet } from "./lens-data";
import "./lens.css";

function Grid({
  sheet,
  pick,
  col,
}: {
  sheet: Sheet;
  pick?: (i: number) => void;
  col?: number;
}) {
  const [sort, order] = useState(-1),
    [desc, flip] = useState(false);
  const columnKeys = sheet.cols.map((name, position) => name + "-" + position);
  const rows =
    sort < 0
      ? sheet.rows
      : [...sheet.rows].sort(
          (a, b) =>
            (desc ? -1 : 1) *
            String(a[sort]).localeCompare(String(b[sort]), "en", {
              numeric: true,
            }),
        );
  return (
    <div className="lensGrid">
      <table>
        <thead>
          <tr>
            {sheet.cols.map((c, i) => (
              <th key={columnKeys[i]}>
                {pick ? (
                  <button
                    type="button"
                    aria-pressed={col === i}
                    onClick={() => {
                      pick(i);
                      flip(sort === i && !desc);
                      order(i);
                    }}
                  >
                    {c} {sort === i ? (desc ? "↓" : "↑") : "↕"}
                  </button>
                ) : (
                  c
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, j) => (
            <tr key={sheet.rows.indexOf(r)}>
              {r.map((v, i) => (
                <td
                  className={col === i ? "focusCell" : ""}
                  key={columnKeys[i]}
                >
                  {v ?? "NULL"}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Desk({
  sheet,
  question,
  save,
  day,
  next,
  initial,
}: {
  sheet: Sheet;
  question: string;
  save: (q: string) => void;
  day: number;
  next: () => void;
  initial: string;
}) {
  const [tab, view] = useState(initial),
    [field, pick] = useState(
      Math.max(
        0,
        sheet.cols.findIndex((_, i) =>
          sheet.rows.some((r) => typeof r[i] === "number"),
        ),
      ),
    ),
    [flat, flatten] = useState(false);
  const [sql, write] = useState(
      /^select\b/i.test(question) ? question : "SELECT * FROM data",
    ),
    [output, result] = useState<Sheet>(),
    [note, say] = useState(""),
    [won, win] = useState(false),
    [running, run] = useState(false);
  const [ask, type] = useState(""),
    [chat, reply] = useState<string[]>([]),
    [angle, tilt] = useState(-9),
    [turn, rotate] = useState(0);
  const [questions, store] = useState<string[]>([]);
  const controls = useDragControls();
  const bars = sheet.rows
    .map((row, index) => ({ value: row[field], index }))
    .filter(
      (bar): bar is { value: number; index: number } =>
        typeof bar.value === "number",
    )
    .slice(0, 12);
  const peak = Math.max(...bars.map((b) => Math.abs(b.value))) || 1;
  const metric = advise(sheet, "sum", field);
  async function execute() {
    run(true);
    say("");
    win(false);
    result(undefined);
    try {
      const data = await query(sheet, sql);
      result(data);
      if (day >= 0) {
        const expected = await query(sheet, cases[day][3]);
        const ok = JSON.stringify(expected.rows) === JSON.stringify(data.rows);
        win(ok);
        say(
          ok
            ? cases[day][4]
            : "Different result. Check the requested fields, totals and row order.",
        );
      }
    } catch (e) {
      say(e instanceof Error ? e.message : "Query failed.");
    } finally {
      run(false);
    }
  }
  function respond(q: string) {
    if (!q.trim()) return;
    const a = advise(sheet, q, field);
    const matched =
      /\b(sum|total|count|many|average|mean|avg|min|max|minimum|maximum|lowest|highest|smallest|biggest|largest)\b/i.test(
        q,
      );
    const answer = matched
      ? a.answer
      : /duplicate/i.test(q)
        ? "Repeated rows: " +
          (sheet.rows.length -
            new Set(sheet.rows.map((r) => JSON.stringify(r))).size)
        : /missing|blank/i.test(q)
          ? sheet.cols
              .map(
                (c, i) =>
                  c +
                  " · " +
                  sheet.rows.filter((r) => r[i] === null).length +
                  " blank",
              )
              .join("\n")
          : "I support totals, averages, min, max, counts, duplicates and blanks. Include a field name or tap a column.";
    reply(Array.from(new Set([q + "\n" + answer, ...chat])).slice(0, 8));
    type("");
    if (matched && a.sql) {
      write(a.sql);
      result(undefined);
      win(false);
      say("");
    }
  }
  return (
    <>
      <div className="row wrap justify-between">
        <button type="button" onClick={() => flatten(!flat)}>
          <Layers size={16} />
          {flat ? "Hologram" : "Switch to 2D"}
        </button>
        <div className="tag">data · {sheet.rows.length} rows</div>
      </div>
      <div className="lensCols">
        <div>
          <div className={flat ? "flatLens" : "projection"}>
            <motion.div
              key={String(flat)}
              className="lift"
              drag={!flat}
              dragMomentum={false}
              dragConstraints={{ left: -45, right: 45, top: -40, bottom: 40 }}
              dragListener={false}
              dragControls={controls}
              style={{ rotateX: flat ? 0 : angle, rotateY: flat ? 0 : turn }}
            >
              <div
                className="tag grip"
                onPointerDown={(e) => controls.start(e)}
              >
                ◇　{flat ? "DATA" : "Drag"}　 /　Tap a column to sort
              </div>
              <Grid sheet={sheet} col={field} pick={pick} />
              {bars.length > 0 && (
                <>
                  <small>
                    {sheet.cols[field]} · Tap a bar to filter in SQL
                  </small>
                  <div className="lensBars">
                    {bars.map(({ value, index }) => (
                      <button
                        type="button"
                        disabled={running}
                        key={index}
                        aria-label={
                          "Filter " +
                          sheet.cols[field] +
                          " by " +
                          value +
                          " at row " +
                          (index + 1)
                        }
                        onClick={() => {
                          view("SQL");
                          write(
                            "SELECT * FROM data WHERE " +
                              sheet.cols[field] +
                              " = " +
                              value,
                          );
                          result(undefined);
                          say("");
                          win(false);
                        }}
                      >
                        <span>{value}</span>
                        <i
                          style={{
                            height: 2 + (50 * Math.abs(value)) / peak,
                            background: value < 0 ? "#ff9485" : undefined,
                          }}
                        />
                      </button>
                    ))}
                  </div>
                </>
              )}
            </motion.div>
          </div>
          {!flat && (
            <div className="row">
              <label>
                Tilt
                <input
                  type="range"
                  min="-35"
                  max="35"
                  value={angle}
                  onChange={(e) => tilt(+e.target.value)}
                />
              </label>
              <label>
                Rotate
                <input
                  type="range"
                  min="-45"
                  max="45"
                  value={turn}
                  onChange={(e) => rotate(+e.target.value)}
                />
              </label>
              <button
                type="button"
                aria-label="Reset perspective"
                onClick={() => {
                  tilt(-9);
                  rotate(0);
                }}
              >
                <RotateCcw size={16} />
              </button>
            </div>
          )}
        </div>
        <div className="lensTools">
          <div className="lensTabs">
            {["SQL", "Chat", "Excel / BI", "Vault"].map((t) => (
              <button
                type="button"
                key={t}
                aria-pressed={tab === t}
                onClick={() => view(t)}
              >
                {t}
              </button>
            ))}
          </div>
          {tab === "SQL" && (
            <>
              {day >= 0 ? (
                <>
                  <div className="tag">
                    Day {day + 1}/5 · {cases[day][0]}
                  </div>
                  <p>{cases[day][1]}</p>
                </>
              ) : (
                <>
                  <label>
                    Custom question
                    <input
                      value={question}
                      maxLength={500}
                      placeholder="Which city had the most orders?"
                      onChange={(e) => save(e.target.value)}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={!question.trim() || questions.includes(question)}
                    onClick={() => store([question, ...questions].slice(0, 20))}
                  >
                    + Add to practice
                  </button>
                  {questions.length > 0 && (
                    <select
                      aria-label="Practice questions"
                      value=""
                      onChange={(e) => save(e.target.value)}
                    >
                      <option value="" disabled>
                        Practice list · this session
                      </option>
                      {questions.map((q) => (
                        <option key={q}>{q}</option>
                      ))}
                    </select>
                  )}
                </>
              )}
              <label>
                SQLite · one SELECT from data
                <textarea
                  disabled={running}
                  value={sql}
                  maxLength={1200}
                  rows={3}
                  onChange={(e) => {
                    write(e.target.value);
                    result(undefined);
                    win(false);
                    say("");
                  }}
                />
              </label>
              <button
                type="button"
                disabled={running}
                className="primary"
                onClick={execute}
              >
                <Play size={16} />
                {running ? "Running…" : "Run SQL"}
              </button>
              {day >= 0 && (
                <details>
                  <summary>Reveal solution</summary>
                  <code>{cases[day][3]}</code>
                </details>
              )}
              <p role="status">{note}</p>
              {won && (
                <button className="primary" type="button" onClick={next}>
                  {day === 4 ? "Finish briefing" : "Next day"}
                </button>
              )}
              {output && (
                <>
                  <b>Result · {output.rows.length} rows</b>
                  <Grid sheet={output} />
                </>
              )}
            </>
          )}
          {tab === "Chat" && (
            <>
              <div className="tag">Offline · rule-based</div>
              <p>
                Ask about a field or select one above. Calculations also fill
                the SQL editor.
              </p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  respond(ask);
                }}
              >
                <input
                  aria-label="Ask about data"
                  maxLength={300}
                  placeholder={"Average " + sheet.cols[field]}
                  value={ask}
                  onChange={(e) => type(e.target.value)}
                />
                <button type="submit">Ask</button>
              </form>
              {question && (
                <button type="button" onClick={() => respond(question)}>
                  Ask scanned question
                </button>
              )}
              {["Total", "Average", "Max", "Count", "Duplicates", "Blanks"].map(
                (t) => (
                  <button type="button" key={t} onClick={() => respond(t)}>
                    {t}
                  </button>
                ),
              )}
              {chat.map((c) => (
                <pre key={c}>{c}</pre>
              ))}
            </>
          )}
          {tab === "Excel / BI" && (
            <>
              <p>
                Tap a column. Use row 1 for headers in Excel and name the
                imported Power BI table data. Match the field names shown here.
              </p>
              {["sum", "average", "max", "count"].map((fn) => (
                <pre key={fn}>
                  {fn === "sum"
                    ? metric.answer
                    : advise(sheet, fn, field).answer}
                </pre>
              ))}
            </>
          )}
          {tab === "Vault" && <Breach key={field} sheet={sheet} col={field} />}
        </div>
      </div>
    </>
  );
}
export default function Lens({ entry }: { entry: string }) {
  const [raw, edit] = useState(sample),
    [q, save] = useState(""),
    [error, warn] = useState(""),
    [image, background] = useState(""),
    [live, setLive] = useState(false),
    [notes, record] = useState("");
  const [day, setDay] = useState(entry === "cases" ? 0 : -1),
    [sheet, load] = useState<Sheet | undefined>(() =>
      entry === "cases"
        ? parseSheet(cases[0][2])
        : entry === "vault"
          ? parseSheet(sample)
          : undefined,
    );
  const [initial, mode] = useState(entry === "vault" ? "Vault" : "SQL");
  function project(text: string, tab = "SQL") {
    try {
      load(parseSheet(text));
      warn("");
      mode(tab);
      setDay(-1);
      window.scrollTo(0, 0);
    } catch (e) {
      warn((e as Error).message);
    }
  }
  function start(i: number) {
    load(parseSheet(cases[i][2]));
    setDay(i);
    mode("SQL");
    window.scrollTo(0, 0);
  }
  return (
    <section className="lens">
      <div className="row justify-between wrap">
        <div>
          <div className="tag">LevelUp　/　Data Lens</div>
          <h2>
            {day >= 0
              ? "Analyst files"
              : sheet
                ? "Live workspace"
                : "Bring paper to life."}
          </h2>
        </div>
        {sheet ? (
          <button
            type="button"
            onClick={() => {
              load(undefined);
              setDay(-1);
            }}
          >
            Scan / edit
          </button>
        ) : (
          <a className="pill" href="#sql">
            SQL campaign ↗
          </a>
        )}
      </div>
      <div
        className={
          "lensStage " + (live ? "streaming " : "") + (sheet ? "projected" : "")
        }
      >
        {image && !live && (
          <img src={image} alt="Captured source" className="lensVideo" />
        )}
        <Capture
          hide={!!sheet}
          live={live}
          setLive={setLive}
          background={background}
          receive={(table, question, note) => {
            if (table || note) edit(table);
            save(question);
            record(note);
            warn("");
          }}
        />
        {sheet ? (
          <Desk
            key={day}
            sheet={sheet}
            question={q}
            save={save}
            day={day}
            initial={initial}
            next={() =>
              day === 4 ? (load(undefined), setDay(-1)) : start(day + 1)
            }
          />
        ) : (
          <>
            <div className="review">
              <div className="tag">Review · local only</div>
              {notes && (
                <>
                  <p>
                    Dashboard text · Verify extracted pairs below. Add missing
                    rows manually as label,value. Keep units separate.
                  </p>
                  <pre>{notes}</pre>
                </>
              )}
              <label>
                Table · {raw === sample ? "example data" : "header first"}
                <textarea
                  rows={5}
                  maxLength={50000}
                  value={raw}
                  onChange={(e) => edit(e.target.value)}
                />
              </label>
              <label>
                Question or SQL
                <input
                  value={q}
                  onChange={(e) => save(e.target.value)}
                  maxLength={1200}
                  placeholder="Optional · scan a question or type one"
                />
              </label>
              <p role="alert">{error}</p>
              <div className="row wrap">
                <button
                  type="button"
                  className="primary"
                  onClick={() => project(raw)}
                >
                  <ScanLine size={18} />
                  Project table
                </button>
                <button
                  type="button"
                  onClick={() => project(raw, "Excel / BI")}
                >
                  Excel / BI
                </button>
                <button type="button" onClick={() => project(raw, "Vault")}>
                  Play Vault
                </button>
                <button
                  type="button"
                  onClick={() => {
                    edit("");
                    save("");
                    record("");
                    background("");
                    warn("");
                  }}
                >
                  Clear
                </button>
              </div>
            </div>
          </>
        )}
      </div>
      {!sheet && (
        <>
          <p>
            Local session · Leaving clears your data. Use printed English, up to
            300 rows and 12 columns. Check OCR and units. Avoid sensitive
            documents.
          </p>
          <button type="button" onClick={() => start(0)}>
            Play the five-day analyst case →
          </button>
        </>
      )}
    </section>
  );
}
