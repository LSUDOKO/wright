/**
 * Runs the Schematron transforms in a persistent worker thread, so a slow document never blocks
 * the server's event loop. One worker per server instance handles one document at a time; the
 * compiled SEF files are parsed once when the worker starts.
 *
 * ponytail: single worker + small queue. Raise MAX_QUEUE or add workers if one instance must
 * serve many concurrent validations.
 */
import path from "node:path";
import { Worker } from "node:worker_threads";

export type RawFailure = { id: string; flag: string; location: string; text: string };
/** root = [namespace-uri, local-name] of the parsed document element; sets is empty for a non-UBL root. */
export type WorkerResult =
  { ok: true; root: [string, string]; sets: RawFailure[][] } | { ok: false; error: string };

export const TIMEOUT_MS = 30_000;
export const MAX_QUEUE = 4;

export class BusyError extends Error {}
export class TimeoutError extends Error {}

// Plain CommonJS, run with { eval: true }: no bundler involvement, paths passed in workerData.
const WORKER_SOURCE = `
const { parentPort, workerData } = require("node:worker_threads");
const fs = require("node:fs");
const SaxonJS = require(workerData.saxon);
const sets = workerData.files.map((f) => JSON.parse(fs.readFileSync(f, "utf8")));
const XP = "//svrl:failed-assert ! map{'id': string(@id), 'flag': string(@flag), 'location': string(@location), 'text': normalize-space(svrl:text)}";
parentPort.on("message", ({ id, xml }) => {
  try {
    // Parsing happens here, off the request thread. Rules only run on a UBL root.
    const root = SaxonJS.XPath.evaluate("parse-xml($xml)/*/(namespace-uri(), local-name())", null, { params: { xml }, resultForm: "array" });
    if (!workerData.namespaces.includes(root[0])) return parentPort.postMessage({ id, result: { ok: true, root, sets: [] } });
    const out = sets.map((sef) => {
      const svrl = SaxonJS.transform({ stylesheetInternal: sef, sourceText: xml, destination: "document" }, "sync").principalResult;
      return SaxonJS.XPath.evaluate(XP, svrl, { namespaceContext: { svrl: "http://purl.oclc.org/dsdl/svrl" }, resultForm: "array" });
    });
    parentPort.postMessage({ id, result: { ok: true, root, sets: out } });
  } catch (err) {
    parentPort.postMessage({ id, result: { ok: false, error: String((err && err.message) || err).split("\\n")[0] } });
  }
});
`;

type Job = { id: number; xml: string; resolve: (r: WorkerResult) => void; reject: (e: Error) => void };

export function createPool(files: string[], namespaces: string[]) {
  let worker: Worker | null = null;
  let current: (Job & { timer: NodeJS.Timeout }) | null = null;
  const queue: Job[] = [];
  let nextId = 0;
  // A stopped worker must be gone before its replacement starts, so at most one runs at a time.
  let stopping: Promise<unknown> | null = null;

  function spawn(): Worker {
    const w = new Worker(WORKER_SOURCE, {
      eval: true,
      workerData: { files, namespaces, saxon: path.join(process.cwd(), "node_modules", "saxon-js") },
    });
    w.on("message", ({ id, result }: { id: number; result: WorkerResult }) => {
      if (!current || current.id !== id) return;
      clearTimeout(current.timer);
      const job = current;
      current = null;
      job.resolve(result);
      pump();
    });
    w.on("error", (err) => fail(err));
    w.on("exit", () => {
      if (worker === w) worker = null;
    });
    w.unref();
    return w;
  }

  function fail(err: Error) {
    const w = worker;
    worker = null;
    if (w) {
      stopping = w.terminate().finally(() => {
        stopping = null;
        pump();
      });
    }
    if (current) {
      clearTimeout(current.timer);
      current.reject(err);
      current = null;
    }
    pump();
  }

  function pump() {
    if (current || stopping || queue.length === 0) return;
    const job = queue.shift()!;
    worker ??= spawn();
    current = { ...job, timer: setTimeout(() => fail(new TimeoutError("timeout")), TIMEOUT_MS) };
    worker.postMessage({ id: job.id, xml: job.xml });
  }

  return function run(xml: string): Promise<WorkerResult> {
    if (queue.length >= MAX_QUEUE) return Promise.reject(new BusyError("busy"));
    return new Promise((resolve, reject) => {
      queue.push({ id: nextId++, xml, resolve, reject });
      pump();
    });
  };
}
