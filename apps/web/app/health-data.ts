import { type Sheet } from "./lens-data";

export function commonMeasures(before: Sheet, after: Sheet) {
  return before.cols.filter((name, i) => {
    const j = after.cols.indexOf(name);
    return (
      j >= 0 &&
      [before.rows.map((r) => r[i]), after.rows.map((r) => r[j])].every(
        (cells) =>
          cells.some((v) => typeof v === "number") &&
          cells.every((v) => v === null || typeof v === "number"),
      )
    );
  });
}

export function compare(
  before: Sheet,
  after: Sheet,
  measure: string,
  dimension: string,
) {
  const groups = new Map<string | number | null, [number, number]>();
  let blanks = 0;
  const totals = [0, 0];
  [before, after].forEach((sheet, period) => {
    const metricIndex = sheet.cols.indexOf(measure);
    const groupIndex = sheet.cols.indexOf(dimension);
    for (const row of sheet.rows) {
      const value = row[metricIndex];
      if (typeof value !== "number") {
        blanks++;
        continue;
      }
      totals[period] += value;
      if (groupIndex < 0) continue;
      const label = row[groupIndex];
      const pair = groups.get(label) ?? [0, 0];
      pair[period] += value;
      groups.set(label, pair);
    }
  });
  const delta = totals[1] - totals[0];
  return {
    previous: totals[0],
    current: totals[1],
    delta,
    percent: totals[0] > 0 ? (delta / totals[0]) * 100 : null,
    blanks,
    groups: Array.from(groups, ([label, [previous, current]]) => ({
      label,
      previous,
      current,
      delta: current - previous,
    })).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)),
  };
}

export function reportSheet(sheet: Sheet): Sheet {
  if (
    sheet.cols.length !== 2 ||
    sheet.cols[0] !== "metric" ||
    sheet.cols[1] !== "value"
  )
    return sheet;
  const cols = sheet.rows.map((row) =>
    String(row[0] ?? "")
      .trim()
      .toLowerCase(),
  );
  if (cols.some((c) => !c) || new Set(cols).size !== cols.length)
    throw Error("Use one labeled row per KPI in each dashboard snapshot.");
  return { cols, rows: [sheet.rows.map((row) => row[1])] };
}
