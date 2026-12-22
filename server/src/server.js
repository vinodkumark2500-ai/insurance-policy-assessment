import "dotenv/config";
import app from "./app.js";
import { connectDatabase } from "./config/db.js";
import { startCpuMonitor } from "./services/cpuMonitor.js";
import { startScheduler } from "./services/scheduler.js";

const port = Number(process.env.PORT || 5000);
try {
  await connectDatabase();
  startCpuMonitor();
  startScheduler();
  app.listen(port, () =>
    console.log(`API listening on http://localhost:${port}`),
  );
} catch (error) {
  console.error("Server startup failed:", error);
  process.exit(1);
}
