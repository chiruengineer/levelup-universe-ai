import { useState } from "react";
import {
  Activity,
  ArrowUpRight,
  Camera,
  Download,
  FileSpreadsheet,
} from "lucide-react";
import { parseSheet, type Sheet } from "./lens-data";
import { compare, commonMeasures, reportSheet } from "./health-data";
import Capture from "./capture";
import "./health.css";

const demo = [
  "region,revenue,orders\nEast,42000,210\nWest,28000,148\nNorth,18500,97\nSouth,22500,123",
  "region,revenue,orders\nEast,51500,246\nWest,24300,132\nNorth,21700,112\nSouth,23100,131",
];
const money = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });
const number = (n: number) => money.format(n);
const signed = (n: number) => (n > 0 ? "+" : "") + number(n);
const labelOf = (label: string | number | null) =>
  label === null ? "(blank)" : String(label);

export function HealthCard() {
  return (
    <a className="healthCard" href="#health">
      <div>
        <span>
          <Activity size={16} /> DASHBOARD HEALTH CHECK
        </span>
        <h2>What moved your numbers?</h2>
        <p>Compare two reports and turn the biggest changes into a briefing.</p>
        <strong>
          Open Health Check <ArrowUpRight size={18} />
        </strong>
      </div>
      <div className="healthArt" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
        <i />
      </div>
    </a>
  );
}

export default function Health() {
  const [inputs, setInputs] = useState(demo);
  const [sources, setSources] = useState(["Sample CSV", "Sample CSV"]);
  const [pair, setPair] = useState<[Sheet, Sheet]>(() => [
    parseSheet(demo[0]),
    parseSheet(demo[1]),
  ]);
  const [metric, setMetric] = useState("revenue");
  const [dimension, setDimension] = useState("region");
  const [message, setMessage] = useState("");
  const [scan, setScan] = useState<number | null>(null);
  const [live, setLive] = useState(false);
  const [snapshot, setSnapshot] = useState(false);
  const [photo, setPhoto] = useState("");
  const [notes, setNotes] = useState("");
  const [dirty, setDirty] = useState(false);
  const measures = commonMeasures(...pair);
  const dimensions = snapshot
    ? []
    : pair[0].cols.filter((c) => c !== metric && pair[1].cols.includes(c));
  const grouping = dimensions.includes(dimension) ? dimension : "";
  const result = compare(...pair, metric, grouping);
  const shown = result.groups.slice(0, 8);
  const scale = Math.max(...shown.map((row) => Math.abs(row.delta)), 1);
  const change =
    result.percent === null
      ? "No positive baseline for a percentage"
      : signed(result.percent) + "% vs. baseline";
  const review = result.blanks
    ? result.blanks +
      " blank measure cells excluded. Verify them before acting."
    : "Verify that both reports use the same filters, units and period length.";
  const brief = [
    "Dashboard Health Check",
    metric +
      " · " +
      number(result.previous) +
      " → " +
      number(result.current) +
      " (" +
      signed(result.delta) +
      ")",
    change,
    ...(shown.length
      ? [
          "Largest changes by " + grouping,
          ...shown.map((g) => labelOf(g.label) + " · " + signed(g.delta)),
        ]
      : []),
    review,
  ].join("\n");

  function update(i: number, text: string, source: string) {
    setInputs((old) => old.map((value, pos) => (pos === i ? text : value)));
    setSources((old) => old.map((value, pos) => (pos === i ? source : value)));
    setDirty(true);
    setMessage("");
  }

  function run() {
    try {
      const baseline = parseSheet(inputs[0]);
      const current = parseSheet(inputs[1]);
      const left = reportSheet(baseline);
      const right = reportSheet(current);
      if ((left !== baseline) !== (right !== current))
        throw Error("Compare two KPI snapshots or two detailed tables.");
      const next: [Sheet, Sheet] = [left, right];
      const matched = commonMeasures(...next);
      if (!matched.length)
        throw Error(
          "Use a shared numeric column in both reports. Match headers and remove currency symbols from data cells.",
        );
      const selected = matched.includes(metric) ? metric : matched[0];
      setPair(next);
      setSnapshot(left !== baseline);
      setMetric(selected);
      if (!next.every((s) => s.cols.includes(dimension))) {
        setDimension(
          next[0].cols.find(
            (c) => !matched.includes(c) && next[1].cols.includes(c),
          ) ?? "",
        );
      }
      setDirty(false);
      setMessage("Comparison updated.");
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Could not read the reports.",
      );
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([brief], { type: "text/plain" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "levelup-briefing.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section className="health">
      <div className="healthHeading">
        <span>
          <Activity size={16} /> DATA LENS · REPORT COMPARISON
        </span>
        <h1>Dashboard Health Check</h1>
        <p>
          See what changed between two reports and where to investigate first.
        </p>
      </div>
      <div className="healthInputs">
        {["Baseline report", "Current report"].map((name, i) => (
          <section className="healthPanel" key={name}>
            <h2>{name}</h2>
            <p>{sources[i]}</p>
            <div className="row wrap">
              <label className="pill">
                <FileSpreadsheet size={16} /> CSV
                <input
                  className="sr-only"
                  aria-label={name + " CSV"}
                  type="file"
                  accept=".csv,.tsv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    if (!file) return;
                    if (file.size > 50000) {
                      setMessage("Use a CSV under 50 KB.");
                      return;
                    }
                    try {
                      update(i, await file.text(), file.name);
                    } catch {
                      setMessage("Could not read the file.");
                    }
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => {
                  setScan(i);
                  setLive(false);
                  setPhoto("");
                  setNotes("");
                }}
              >
                <Camera size={16} /> Scan
              </button>
            </div>
            <details>
              <summary>Review or paste data</summary>
              <textarea
                aria-label={name + " data"}
                value={inputs[i]}
                rows={5}
                maxLength={50000}
                onChange={(e) => update(i, e.target.value, "Edited data")}
              />
            </details>
          </section>
        ))}
      </div>
      {scan !== null && (
        <section className="healthPanel healthScan">
          <div className="row justify-between">
            <h2>Scan {scan === 0 ? "baseline" : "current"} report</h2>
            <button type="button" onClick={() => setScan(null)}>
              Close scan
            </button>
          </div>
          <p>
            Use Table mode for comparable rows. For KPI photos, confirm both
            labels and units before comparing.
          </p>
          <Capture
            key={scan}
            live={live}
            setLive={setLive}
            background={setPhoto}
            hide={false}
            receive={(table, _, text) => {
              setNotes(text);
              if (table) update(scan, table, "Scanned or imported data");
              else
                setMessage(
                  "No table recovered. Use a clearer crop or paste the data.",
                );
            }}
          />
          {photo && (
            <img className="healthPhoto" src={photo} alt="Captured report" />
          )}
          {notes && (
            <details>
              <summary>Recognized dashboard text</summary>
              <pre>{notes}</pre>
            </details>
          )}
        </section>
      )}
      <div className="row wrap healthActions">
        <button type="button" className="primary" onClick={run}>
          Compare reports <ArrowUpRight size={17} />
        </button>
        {dirty && (
          <span>
            Inputs edited · results below are from the last comparison.
          </span>
        )}
        <span role="status">{message}</span>
      </div>
      <div className="healthResults">
        <div className="healthPanel healthSummary">
          <div className="row wrap">
            <label>
              Measure
              <select
                value={metric}
                onChange={(e) => setMetric(e.target.value)}
              >
                {measures.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Break down by
              <select
                value={grouping}
                onChange={(e) => setDimension(e.target.value)}
              >
                <option value="">None</option>
                {dimensions.map((d) => (
                  <option key={d}>{d}</option>
                ))}
              </select>
            </label>
          </div>
          <p>
            {snapshot
              ? "One visible KPI per snapshot · verify its unit"
              : "Additive totals · use the same units and period length"}
          </p>
          <strong className="healthNumber">{signed(result.delta)}</strong>
          <p>{change}</p>
          <dl>
            <div>
              <dt>Baseline</dt>
              <dd>{number(result.previous)}</dd>
            </div>
            <div>
              <dt>Current</dt>
              <dd>{number(result.current)}</dd>
            </div>
          </dl>
          <p>{review}</p>
          <button type="button" disabled={dirty} onClick={download}>
            <Download size={16} /> Download briefing
          </button>
        </div>
        <div className="healthPanel healthDrivers">
          <h2>Largest changes</h2>
          <p>
            {shown.length
              ? "By " +
                grouping +
                " · showing " +
                shown.length +
                " of " +
                result.groups.length
              : "Choose a shared breakdown field for detailed tables. KPI snapshots show one value per measure."}
          </p>
          {shown.map((row) => (
            <div className="healthDriver" key={JSON.stringify(row.label)}>
              <div className="row justify-between">
                <strong>{labelOf(row.label)}</strong>
                <span>{signed(row.delta)}</span>
              </div>
              <div className="healthTrack" aria-hidden="true">
                <i
                  key={row.delta}
                  className={row.delta < 0 ? "negative" : ""}
                  style={{ width: (Math.abs(row.delta) / scale) * 100 + "%" }}
                />
              </div>
              <small>
                {number(row.previous)} → {number(row.current)}
              </small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
