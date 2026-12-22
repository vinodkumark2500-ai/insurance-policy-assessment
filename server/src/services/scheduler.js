import cron from "node-cron";
import { ScheduledMessage, Message } from "../models/index.js";

export function startScheduler() {
  cron.schedule(
    "* * * * * *",
    async () => {
      try {
        const dueMessages = await ScheduledMessage.find({
          status: "pending",
          scheduledAt: { $lte: new Date() },
        }).limit(50);
        for (const item of dueMessages) {
          await Message.updateOne(
            { scheduledMessageId: item._id },
            {
              $setOnInsert: {
                scheduledMessageId: item._id,
                message: item.message,
                insertedAt: new Date(),
              },
            },
            { upsert: true },
          );
          await ScheduledMessage.updateOne(
            { _id: item._id, status: "pending" },
            { $set: { status: "processed", processedAt: new Date() } },
          );
          console.log(`[SCHEDULER] Message inserted: ${item._id}`);
        }
      } catch (error) {
        console.error("[SCHEDULER] Processing error:", error.message);
      }
    },
    { timezone: process.env.SCHEDULER_TIMEZONE || "Asia/Kolkata" },
  );
}
