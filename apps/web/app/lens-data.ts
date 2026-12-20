import Papa from "papaparse";
export type Cell = string | number | null;
export type Sheet = { cols: string[]; rows: Cell[][] };
export const sample =
  "city,orders,sales\nPune,18,540\nDelhi,22,880\nKochi,12,360\nSurat,31,930\nMumbai,27,810\nJaipur,14,420";
export function parseSheet(text: string): Sheet {
  if (text.length > 50000) throw Error("Use at most 50,000 characters.");
  const source = text.trim().replace(/\r\n?/g, "\n");
  const header = source.split("\n")[0];
  const delimiter = [",", "\t", ";", "|"].find((d) => header.includes(d));
  const parsed = delimiter
    ? Papa.parse<string[]>(source, { delimiter, skipEmptyLines: "greedy" })
    : null;
  if (parsed?.errors.length) throw Error("Check quotes and separators.");
  const [names, ...body] =
    parsed?.data ??
    source
      .split("\n")
      .filter((s) => s.trim())
      .map((line) => line.trim().split(/\s+/));
  if (!names?.length || !body.length || body.length > 300 || names.length > 12)
    throw Error("Use a header and 1–300 rows with up to 12 columns.");
  const cols = names.map((name, i) => {
    const id = name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return !id
      ? "field_" + (i + 1)
      : /^[0-9]|^(select|group|order|index|where|from|table|limit|by|values|as|case|in|join|null|and|or|to|on|when|returning|distinct|transaction)$/i.test(
            id,
          )
        ? "field_" + id
        : id;
  });
  if (new Set(cols).size !== cols.length || cols.some((x) => x.length > 48))
    throw Error("Give columns unique short names.");
  const rows = body.map((row, i) => {
    if (row.length !== cols.length)
      throw Error(
        "Row " +
          (i + 2) +
          " needs " +
          cols.length +
          " fields. Separate multi-word values with commas.",
      );
    return row.map((raw) => {
      const v = raw.trim();
      if (v.length > 180) throw Error("Use cells up to 180 characters.");
      if (!v) return null;
      return /^-?(0|[1-9]\d*)(\.\d+)?$/.test(v) &&
        Math.abs(+v) <= Number.MAX_SAFE_INTEGER
        ? +v
        : v;
    });
  });
  return { cols, rows };
}
export function readPhoto(text: string) {
  const cleaned = text
    .trim()
    .replace(/[¦|]/g, " ")
    .replace(/[ \t]+/g, " ");
  const lines = cleaned
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
  const q = lines.findIndex(
    (s) =>
      /^(select|show|which|how|find|what|list|question|calculate|write|display|give|return)\b/i.test(
        s,
      ) || s.endsWith("?"),
  );
  const table = q === -1 ? lines : lines.slice(0, q);
  return {
    table: table.length >= 2 ? table.join("\n") : "",
    question:
      q === -1 ? (table.length < 2 ? cleaned : "") : lines.slice(q).join(" "),
  };
}
export function advise(sheet: Sheet, question: string, selected: number) {
  const q = question.toLowerCase();
  const col = sheet.cols.findIndex((c) =>
    new RegExp("\\b" + c + "\\b").test(q),
  );
  const i = col < 0 ? selected : col;
  const name = sheet.cols[i],
    range = String.fromCharCode(65 + i),
    cells = range + "2:" + range + (sheet.rows.length + 1);
  const values = sheet.rows.map((r) => r[i]).filter((v) => v !== null);
  const count = /\b(count|many|number of)\b/.test(q);
  const fn = count
    ? "COUNT"
    : /avg|average|mean/.test(q)
      ? "AVG"
      : /minimum|smallest|lowest|\bmin\b/.test(q)
        ? "MIN"
        : /maximum|biggest|largest|highest|\bmax\b/.test(q)
          ? "MAX"
          : "SUM";
  if (!count && (!values.length || values.some((v) => typeof v !== "number")))
    return {
      answer:
        "Choose a numeric field for this calculation, or ask for a count.",
      sql: "",
    };
  const vals = values as number[];
  const sum = vals.reduce((a, b) => a + b, 0);
  const n = count
    ? values.length
    : fn === "AVG"
      ? sum / vals.length
      : fn === "MAX"
        ? Math.max(...vals)
        : fn === "MIN"
          ? Math.min(...vals)
          : sum;
  const f = count ? "COUNTA" : fn === "AVG" ? "AVERAGE" : fn;
  const sql = "SELECT " + fn + "(" + name + ") FROM data";
  return {
    answer:
      fn +
      " · " +
      name +
      " = " +
      Number(n.toFixed(6)) +
      "\nExcel   =" +
      f +
      "(" +
      cells +
      ")\nPower BI   Metric = " +
      f +
      "('data'[" +
      name +
      "])\n" +
      sql,
    sql,
  };
}
export function query(sheet: Sheet, sql: string) {
  return new Promise<Sheet>((resolve, reject) => {
    const w = new Worker("/query-worker.js");
    const timer = setTimeout(() => {
      w.terminate();
      reject(Error("Query timed out. Try a simpler query."));
    }, 5000);
    w.onmessage = (e) => {
      clearTimeout(timer);
      w.terminate();
      if (e.data.error) reject(Error(e.data.error));
      else resolve(e.data);
    };
    w.onerror = () => {
      clearTimeout(timer);
      w.terminate();
      reject(Error("Could not start local SQLite. Reload to retry."));
    };
    w.postMessage({ ...sheet, sql });
  });
}
