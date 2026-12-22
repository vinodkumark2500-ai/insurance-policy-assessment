import { Worker } from "node:worker_threads";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
export function runImportWorker(filePath, mongoUri) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      path.resolve(here, "../workers/importWorker.js"),
      {
        workerData: { filePath, mongoUri },
      },
    );
    let settled = false;
    worker.on("message", (message) => {
      if (message.type === "done") {
        settled = true;
        resolve(message);
      }
      if (message.type === "error") {
        settled = true;
        reject(new Error(message.message));
      }
    });
    worker.on("error", (error) => {
      if (!settled) reject(error);
    });
    worker.on("exit", (code) => {
      if (code !== 0 && !settled)
        reject(new Error(`Import worker stopped with code ${code}`));
    });
  });
}
