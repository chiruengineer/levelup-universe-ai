// One short-lived worker and one empty in-memory database per request.
importScripts("/lens/sql-wasm.js");
self.onmessage = async ({ data: { cols, rows, sql } }) => {
  try {
    const query = sql.trim().replace(/;$/, "");
    if (
      query.length > 1200 ||
      !/^select\b/i.test(query) ||
      /;|--|\/\*|\b(join|union|intersect|except|pragma\w*|sqlite_\w*|load_extension|randomblob|zeroblob|printf|format|group_concat|string_agg|json\w*|hex|quote|replace|char|unhex|over)\b/i.test(
        query,
      ) ||
      (query.match(/\bselect\b/gi) || []).length !== 1 ||
      !/\bfrom\s+data\s*(?:(?:where|group\s+by|order\s+by|limit)\b|$)/i.test(
        query,
      ) ||
      (query.match(/\bfrom\b/gi) || []).length !== 1 ||
      /['"]/.test(query.split(/\bfrom\b/i)[0].replace(/'[^']*'/g, ""))
    )
      throw Error(
        "Use one SELECT … FROM data with optional filters, grouping or sorting.",
      );
    // Reject disguised functions and additional sources before the SQLite parser.
    if (/["\x60\[\]]/.test(query) || /\bfrom\s+data\s*,/i.test(query))
      throw Error("Use plain column names and single quotes for text.");
    const SQL = await initSqlJs({ locateFile: (f) => "/lens/" + f });
    const db = new SQL.Database();
    db.run(
      "CREATE TABLE data (" + cols.map((c) => '"' + c + '"').join(",") + ")",
    );
    const insert = db.prepare(
      "INSERT INTO data VALUES (" + cols.map(() => "?").join(",") + ")",
    );
    for (const row of rows) insert.run(row);
    insert.free();
    const stmt = db.prepare(query);
    const result = { cols: stmt.getColumnNames(), rows: [] };
    if (result.cols.length > 24) throw Error("Select up to 24 columns.");
    while (stmt.step()) {
      const row = stmt.get();
      if (
        row.some(
          (x) =>
            (typeof x === "object" && x !== null) || String(x).length > 1024,
        )
      )
        throw Error("Result too large.");
      result.rows.push(row);
    }
    self.postMessage(result);
  } catch (error) {
    self.postMessage({ error: error.message });
  }
};
