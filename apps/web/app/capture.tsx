import { Camera, ScanLine, ImagePlus, FileSpreadsheet } from "lucide-react";
import { useRef, useState, useEffect } from "react";
import { readPhoto } from "./lens-data";

export default function Capture({
  receive,
  background,
  live,
  setLive,
  hide,
}: {
  receive: (table: string, q: string, note: string) => void;
  background: (s: string) => void;
  live: boolean;
  setLive: (v: boolean) => void;
  hide: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    alive = useRef(true);
  const [message, say] = useState(""),
    [busy, setBusy] = useState(false),
    [mode, change] = useState("Table");
  function stop() {
    stream.current?.getTracks().forEach((t) => {
      t.stop();
    });
    stream.current = null;
    setLive(false);
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stream.current?.getTracks().forEach((t) => {
        t.stop();
      });
    };
  }, []);
  async function start() {
    try {
      say("");
      setBusy(true);
      const feed = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1920 } },
        audio: false,
      });
      if (!alive.current || !video.current) {
        feed.getTracks().forEach((t) => {
          t.stop();
        });
        return;
      }
      stream.current = feed;
      video.current.srcObject = feed;
      setLive(true);
      await video.current.play();
    } catch {
      stop();
      say(
        "Camera unavailable. Allow camera access on HTTPS or choose a photo.",
      );
    } finally {
      setBusy(false);
    }
  }
  async function scan(file?: File) {
    setBusy(true);
    say("Reading on this device…");
    try {
      if (file && file.size > 12000000)
        throw Error("Choose an image under 12 MB.");
      const src = file ? await createImageBitmap(file) : video.current!;
      const w = src instanceof HTMLVideoElement ? src.videoWidth : src.width,
        h = src instanceof HTMLVideoElement ? src.videoHeight : src.height;
      if (!w || !h) throw Error("Wait for a clear frame and try again.");
      const scale = Math.min(2, 1920 / Math.max(w, h));
      const canvas = document.createElement("canvas");
      canvas.width = w * scale;
      canvas.height = h * scale;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(src, 0, 0, canvas.width, canvas.height);
      if (src instanceof ImageBitmap) src.close();
      background(canvas.toDataURL("image/jpeg", 0.78));
      const { createWorker, PSM } = await import("tesseract.js");
      const base = location.origin + "/lens/";
      const worker = await createWorker("eng", 1, {
        workerPath: base + "worker.min.js",
        workerBlobURL: false,
        langPath: base,
        corePath: base + "tesseract-core-lstm.wasm.js",
        cacheMethod: "none",
        errorHandler: () => {},
      });
      try {
        await worker.setParameters({
          tessedit_pageseg_mode:
            mode === "Dashboard" ? PSM.SPARSE_TEXT : PSM.SINGLE_BLOCK,
        });
        const { data } = await worker.recognize(canvas);
        const text = data.text.trim().slice(0, 50000);
        if (!text)
          throw Error("No print detected. Move closer and avoid reflections.");
        const { table, question } = readPhoto(text);
        if (mode === "Dashboard") {
          const metrics: string[] = [];
          let previous = "";
          for (const line of text
            .split("\n")
            .map((v) => v.trim())
            .filter(Boolean)) {
            const match = line.match(
              /^(?:(.+?)\s+)?([$₹€£]?)\s*(-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)\s*(%|[KMB])?$/i,
            );
            if (!match) {
              previous = line;
              continue;
            }
            const label = match[1] || previous;
            previous = "";
            if (!label) continue;
            const unit = match[2] + (match[4] || "");
            metrics.push(
              label.replaceAll(",", " ") +
                (unit ? " (" + unit + ")" : "") +
                "," +
                match[3].replaceAll(",", ""),
            );
          }
          receive(
            metrics.length ? "metric,value\n" + metrics.join("\n") : "",
            "",
            text,
          );
        } else if (mode === "Question") receive("", text, "");
        else receive(table || (!question ? text : ""), question, "");
        say("Read complete · Check every field before projecting.");
      } finally {
        await worker.terminate();
      }
    } catch (e) {
      say(
        e instanceof Error
          ? e.message
          : "Could not read image. Try a cropped photo or paste text.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <video
        className={live ? "lensVideo" : "hidden"}
        ref={video}
        playsInline
        muted
        aria-label="Live camera"
      />
      <div hidden={hide} className="capture">
        <div className="lensTabs">
          {["Table", "Question", "Dashboard"].map((m) => (
            <button
              key={m}
              disabled={busy}
              type="button"
              aria-pressed={mode === m}
              onClick={() => change(m)}
            >
              {m}
            </button>
          ))}
        </div>
        <p>
          {mode === "Dashboard"
            ? "Crop to a KPI and value. Only visible text is read. Hidden data, chart heights and measures cannot be recovered."
            : mode === "Question"
              ? "Fill the frame with one printed SQL prompt. It will attach to the current table."
              : "Frame a printed header and aligned rows. Use clear English print and even lighting."}
        </p>
        <div className="row wrap">
          {live ? (
            <>
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={() => scan()}
              >
                <ScanLine />
                Capture
              </button>
              <button type="button" onClick={stop}>
                Stop camera
              </button>
            </>
          ) : (
            <button
              type="button"
              className="primary"
              disabled={busy}
              onClick={start}
            >
              <Camera />
              Camera
            </button>
          )}
          <label className="pill">
            <ImagePlus size={18} />
            Photo
            <input
              className="sr-only"
              disabled={busy}
              type="file"
              accept="image/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (f) scan(f);
              }}
            />
          </label>
          <label className="pill">
            <FileSpreadsheet size={18} />
            CSV
            <input
              className="sr-only"
              disabled={busy}
              type="file"
              accept=".csv,.tsv,text/csv"
              onChange={async (e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                if (!f) return;
                if (f.size > 50000) return say("Choose a CSV under 50 KB.");
                try {
                  receive(await f.text(), "", "");
                  background("");
                  say("CSV loaded. Review the headers.");
                } catch {
                  say("Could not read file.");
                }
              }}
            />
          </label>
        </div>
        <div role="status">{message}</div>
      </div>
      {hide && live && (
        <button className="stopCam" type="button" onClick={stop}>
          Stop camera
        </button>
      )}
    </>
  );
}
