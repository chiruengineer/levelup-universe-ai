import { useState } from "react";
import { advise, type Sheet } from "./lens-data";

const format = new Intl.NumberFormat("en-US", { maximumSignificantDigits: 7 });
function Cards({ sheet }: { sheet: Sheet }) {
  return (
    <div className="report">
      <h3>Dashboard review</h3>
      <p>
        Confirm the reporting period, currency and active filters against the
        original screen. Each card keeps its own unit.
      </p>
      {sheet.rows.map((row) => {
        const name = String(row[0] ?? "Unnamed metric");
        const rate = /%|rate|margin|conversion|retention|churn/i.test(name);
        const money = /sales|revenue|profit|cost|spend|budget/i.test(name);
        return (
          <article key={sheet.rows.indexOf(row)}>
            <strong>
              {name} · {row[1] ?? "Missing"}
            </strong>
            <p>
              {rate
                ? "Use a line chart against a target. Request numerator and denominator by period to calculate a weighted rate."
                : money
                  ? "Compare actuals with budget by month. Break the variance down by product or region in a waterfall chart."
                  : "Use a KPI card with the prior period beside it. Request dated records to show the trend and check what each row counts."}
            </p>
          </article>
        );
      })}
      <h4>Build these cards</h4>
      <p>
        Keep one row per metric. In Excel put the chosen metric label in D2 and
        use the lookup below. In Power BI import as data, use a card filtered to
        one metric and add this measure. A blank result signals missing or
        conflicting values.
      </p>
      <pre>
        =XLOOKUP(D2,A2:A{sheet.rows.length + 1},B2:B{sheet.rows.length + 1})
        {"\n"}Card value = SELECTEDVALUE('data'[value])
      </pre>
    </div>
  );
}

export default function Analysis({
  sheet,
  field,
}: {
  sheet: Sheet;
  field: number;
}) {
  const { cols, rows } = sheet;
  const numeric = cols.filter(
    (_, i) =>
      rows.some((r) => typeof r[i] === "number") &&
      rows.every((r) => r[i] === null || typeof r[i] === "number"),
  );
  const [metric, choose] = useState(
    numeric.includes(cols[field]) ? cols[field] : numeric[0],
  );
  const [by, group] = useState(cols.find((c) => !numeric.includes(c)) ?? "");
  const [operation, change] = useState("Auto");
  if (cols[0] === "metric" && cols[1] === "value")
    return <Cards sheet={sheet} />;
  const missing = rows.flat().filter((v) => v === null).length;
  const duplicates =
    rows.length - new Set(rows.map((r) => JSON.stringify(r))).size;
  const quality = (
    <p>
      {rows.length} rows · {missing} blank cells · {duplicates} repeated rows.
      Verify repeats before removing them.
    </p>
  );
  if (!metric)
    return (
      <>
        {quality}
        <p>
          Check decimal separators, currency symbols and OCR errors. Use one
          numeric column with units in the header.
        </p>
      </>
    );
  const index = cols.indexOf(metric);
  const dimension = by === metric ? "" : by;
  const key = cols.indexOf(dimension);
  const average =
    operation === "Average" ||
    (operation === "Auto" &&
      /price|rating|rate|percent|margin|average|score|temperature/i.test(
        metric,
      ));
  const agg = average ? "Average" : "Sum";
  const groups = new Map<string, number[]>();
  const values: number[] = [];
  for (const row of rows) {
    const value = row[index];
    if (typeof value !== "number") continue;
    values.push(value);
    const label = key < 0 ? "All rows" : String(row[key] ?? "(blank)");
    if (!groups.has(label)) groups.set(label, []);
    groups.get(label)?.push(value);
  }
  const calculate = (nums: number[]) =>
    nums.reduce((s, v) => s + v, 0) / (average ? nums.length : 1);
  const series = Array.from(groups, ([label, nums]) => ({
    label,
    value: calculate(nums),
  }));
  const dated =
    key >= 0 && series.every((s) => /^\d{4}-\d{2}(-\d{2})?$/.test(s.label));
  const ranked = series.slice().sort((a, b) => b.value - a.value);
  const visible = dated
    ? series.sort((a, b) => a.label.localeCompare(b.label)).slice(-8)
    : ranked.slice(0, 8);
  const max = Math.max(...visible.map((s) => Math.abs(s.value))) || 1;
  const other = numeric.find((c) => c !== metric && c !== dimension);
  const slicer = cols.find((c) => c !== dimension && !numeric.includes(c));
  return (
    <div className="report">
      <h3>Dashboard builder</h3>
      <div className="row wrap">
        <label>
          Measure
          <select value={metric} onChange={(e) => choose(e.target.value)}>
            {numeric.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
        <label>
          Group by
          <select value={dimension} onChange={(e) => group(e.target.value)}>
            <option value="">All rows</option>
            {cols
              .filter((c) => c !== metric)
              .map((c) => (
                <option key={c}>{c}</option>
              ))}
          </select>
        </label>
        <label>
          Calculation
          <select value={operation} onChange={(e) => change(e.target.value)}>
            <option>Auto</option>
            <option>Sum</option>
            <option>Average</option>
          </select>
        </label>
      </div>
      <article>
        <strong>
          {agg} of {metric} · {format.format(calculate(values))}
        </strong>
        <p>
          {values.length} numeric values · Range{" "}
          {format.format(Math.min(...values))} to{" "}
          {format.format(Math.max(...values))}
        </p>
        {dimension && (
          <>
            <p>
              Highest {dimension} by {agg.toLowerCase()} · {ranked[0].label} (
              {format.format(ranked[0].value)})
            </p>
            {dated && series.length > 1 && (
              <p>
                Change from {series[0].label} to{" "}
                {series[series.length - 1].label} ·{" "}
                {format.format(
                  series[series.length - 1].value - series[0].value,
                )}
              </p>
            )}
            <small>
              {dated ? "Latest" : "Top"} {visible.length} of {series.length} ·
              Bar length shows magnitude
            </small>
            {visible.map((s) => (
              <div key={s.label} className="reportBar">
                <span>{s.label}</span>
                <i
                  style={{
                    width: (100 * Math.abs(s.value)) / max + "%",
                    background: s.value < 0 ? "#ff9284" : undefined,
                  }}
                />
                {format.format(s.value)}
              </div>
            ))}
          </>
        )}
      </article>
      {quality}
      <h4>Suggested layout</h4>
      <p>
        Lead with a {metric} card.{" "}
        {dated
          ? "Place a line chart below it with " +
            dimension +
            " on the time axis."
          : dimension
            ? "Rank " +
              dimension +
              " by " +
              metric +
              " in a horizontal bar chart."
            : "Show a histogram of " +
              metric +
              " to reveal its distribution."}{" "}
        {other &&
          "Use a scatter plot of " +
            other +
            " against " +
            metric +
            " to investigate outliers."}{" "}
        {slicer && "Add a " + slicer + " slicer."}
      </p>
      <h4>Excel and Power BI</h4>
      <p>
        In Excel use headers in row 1.{" "}
        {dimension &&
          "Insert a PivotTable with " +
            dimension +
            " in Rows and " +
            agg +
            " of " +
            metric +
            " in Values."}{" "}
        In Power BI name the table data and use the normalized headers shown
        above.{" "}
        {dimension &&
          "Put " + dimension + " on the category axis and Metric in Values."}
      </p>
      <pre>{advise(sheet, average ? "average" : "sum", index).answer}</pre>
      {average && (
        <p>
          Average weights each numeric row equally. For rates with different
          group sizes use the underlying totals.
        </p>
      )}
    </div>
  );
}
