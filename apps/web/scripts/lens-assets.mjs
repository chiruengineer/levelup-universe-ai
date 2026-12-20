import { mkdirSync, copyFileSync } from "node:fs";
mkdirSync("public/lens", { recursive: true });
for (const asset of [
  "sql.js/dist/sql-wasm.js",
  "sql.js/dist/sql-wasm.wasm",
  "tesseract.js/dist/worker.min.js",
  "tesseract.js-core/tesseract-core-lstm.wasm.js",
  "@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz",
])
  copyFileSync(
    "node_modules/" + asset,
    "public/lens/" + asset.split("/").pop(),
  );
