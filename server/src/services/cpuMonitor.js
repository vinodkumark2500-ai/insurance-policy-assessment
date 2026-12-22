import os from "node:os";

let previous = os.cpus().map((cpu) => ({ ...cpu.times }));
let consecutiveHighReadings = 0;
let latest = {
  usagePercent: 0,
  thresholdPercent: 70,
  status: "starting",
  sampledAt: null,
};

function calculateCpuUsage() {
  const current = os.cpus().map((cpu) => cpu.times);
  let idle = 0,
    total = 0;
  current.forEach((times, index) => {
    const old = previous[index] || times;
    const idleDelta = times.idle - old.idle;
    const totalDelta = Object.keys(times).reduce(
      (sum, key) => sum + (times[key] - old[key]),
      0,
    );
    idle += idleDelta;
    total += totalDelta;
  });
  previous = current.map((times) => ({ ...times }));
  return total > 0 ? Math.max(0, Math.min(100, (1 - idle / total) * 100)) : 0;
}

export function startCpuMonitor() {
  const interval = Number(process.env.CPU_CHECK_INTERVAL_MS || 5000);
  const threshold = Number(process.env.CPU_THRESHOLD_PERCENT || 70);
  const required = Number(process.env.CPU_THRESHOLD_CONSECUTIVE_CHECKS || 3);
  setInterval(() => {
    const usagePercent = Number(calculateCpuUsage().toFixed(2));
    latest = {
      usagePercent,
      thresholdPercent: threshold,
      status: usagePercent >= threshold ? "high" : "normal",
      sampledAt: new Date(),
    };
    consecutiveHighReadings =
      usagePercent >= threshold ? consecutiveHighReadings + 1 : 0;
    console.log(`[CPU] ${usagePercent}% (threshold ${threshold}%)`);
    if (consecutiveHighReadings >= required) {
      console.error(
        "[CPU] Threshold exceeded repeatedly. Exiting for process-manager restart.",
      );
      process.exit(1);
    }
  }, interval).unref();
}
export function getCpuStatus() {
  return latest;
}
