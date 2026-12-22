import { Router } from "express";
import multer from "multer";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { fromZonedTime } from "date-fns-tz";
import { runImportWorker } from "../services/importService.js";
import { getCpuStatus } from "../services/cpuMonitor.js";
import {
  Agent,
  User,
  UserAccount,
  LOB,
  Carrier,
  Policy,
  ScheduledMessage,
  Message,
} from "../models/index.js";

const router = Router();
const here = path.dirname(fileURLToPath(import.meta.url));
const uploadDir = path.resolve(here, "../../uploads");
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  dest: uploadDir,
  limits: { fileSize: 20 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(
      ext === ".csv" || ext === ".xlsx" || ext === ".xls"
        ? null
        : new Error("Only CSV/XLSX/XLS files are supported"),
      ext === ".csv" || ext === ".xlsx" || ext === ".xls",
    );
  },
});

router.get("/health", (_req, res) =>
  res.json({ status: "ok", database: "connected" }),
);

router.post("/upload", upload.single("file"), async (req, res, next) => {
  if (!req.file)
    return res
      .status(400)
      .json({ message: "Upload a CSV/XLSX file in form field 'file'." });
  const ext = path.extname(req.file.originalname).toLowerCase();
  const finalPath = `${req.file.path}${ext}`;
  try {
    fs.renameSync(req.file.path, finalPath);
    const result = await runImportWorker(finalPath, process.env.MONGODB_URI);
    res.json({ message: "Import completed", result });
  } catch (error) {
    next(error);
  } finally {
    fs.existsSync(finalPath) && fs.unlinkSync(finalPath);
  }
});

router.get("/policies/search", async (req, res, next) => {
  try {
    const username = String(req.query.username || "").trim();
    if (!username)
      return res
        .status(400)
        .json({ message: "username query parameter is required." });
    const user = await User.findOne({
      $or: [
        { email: username.toLowerCase() },
        { firstName: new RegExp(`^${escapeRegex(username)}$`, "i") },
      ],
    });
    if (!user) return res.json({ user: null, policies: [] });
    const policies = await Policy.find({ userId: user._id })
      .populate("categoryId", "categoryName")
      .populate("carrierId", "companyName")
      .populate("agentId", "agentName")
      .populate("accountId", "accountName");
    res.json({ user, policies });
  } catch (error) {
    next(error);
  }
});

router.get("/policies/aggregate", async (_req, res, next) => {
  try {
    const result = await Policy.aggregate([
      {
        $group: {
          _id: "$userId",
          policyCount: { $sum: 1 },
          policies: {
            $push: {
              policyNumber: "$policyNumber",
              policyStartDate: "$policyStartDate",
              policyEndDate: "$policyEndDate",
            },
          },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          firstName: "$user.firstName",
          email: "$user.email",
          policyCount: 1,
          policies: 1,
        },
      },
      { $sort: { firstName: 1 } },
    ]);
    res.json(result);
  } catch (error) {
    next(error);
  }
});

router.post("/messages/schedule", async (req, res, next) => {
  try {
    const { message, day, time } = req.body;
    if (!message || !day || !time)
      return res
        .status(400)
        .json({ message: "message, day and time are required." });
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(time)) {
      return res
        .status(400)
        .json({ message: "Use day=YYYY-MM-DD and time=HH:mm." });
    }
    const scheduledAt = fromZonedTime(
      `${day}T${time}:00`,
      process.env.SCHEDULER_TIMEZONE || "Asia/Kolkata",
    );
    if (Number.isNaN(scheduledAt.getTime()))
      return res.status(400).json({ message: "Invalid date/time." });
    if (scheduledAt <= new Date())
      return res
        .status(400)
        .json({ message: "Scheduled date/time must be in the future." });
    const saved = await ScheduledMessage.create({
      message: String(message).trim(),
      scheduledAt,
    });
    res.status(201).json({ message: "Message scheduled", data: saved });
  } catch (error) {
    next(error);
  }
});

router.get("/messages", async (_req, res, next) => {
  try {
    res.json(await ScheduledMessage.find().sort({ scheduledAt: 1 }).limit(100));
  } catch (error) {
    next(error);
  }
});
router.get("/monitor/cpu", (_req, res) => res.json(getCpuStatus()));
router.get("/meta/counts", async (_req, res, next) => {
  try {
    const [users, policies, agents, carriers, categories] = await Promise.all([
      User.countDocuments(),
      Policy.countDocuments(),
      Agent.countDocuments(),
      Carrier.countDocuments(),
      LOB.countDocuments(),
    ]);
    res.json({ users, policies, agents, carriers, categories });
  } catch (error) {
    next(error);
  }
});
export default router;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
