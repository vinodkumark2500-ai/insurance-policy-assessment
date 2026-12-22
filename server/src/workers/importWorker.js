import { parentPort, workerData } from "node:worker_threads";
import mongoose from "mongoose";
import XLSX from "xlsx";
import {
  Agent,
  User,
  UserAccount,
  LOB,
  Carrier,
  Policy,
} from "../models/index.js";
import { get, parseDate } from "../utils/normalize.js";

async function upsertRow(row, counts) {
  const agentName = get(row, "agent", "agent_name", "agentName");
  const firstName = get(row, "firstname", "first_name", "firstName");
  const email = get(row, "email").toLowerCase();
  const accountName = get(row, "account_name", "accountName");
  const categoryName = get(row, "category_name", "categoryName");
  const companyName = get(row, "company_name", "companyName");
  const policyNumber = get(row, "policy_number", "policyNumber");

  let agent;
  if (agentName) {
    agent = await Agent.findOneAndUpdate(
      { agentName },
      { $setOnInsert: { agentName } },
      { upsert: true, new: true },
    );
  }

  let user;
  if (email) {
    user = await User.findOneAndUpdate(
      { email },
      {
        $set: {
          ...(firstName ? { firstName } : {}),
          ...(get(row, "dob") ? { dob: parseDate(get(row, "dob")) } : {}),
          ...(get(row, "address") ? { address: get(row, "address") } : {}),
          ...(get(row, "phone", "phone_number")
            ? { phone: get(row, "phone", "phone_number") }
            : {}),
          ...(get(row, "state") ? { state: get(row, "state") } : {}),
          ...(get(row, "zip", "zip_code")
            ? { zip: get(row, "zip", "zip_code") }
            : {}),
          ...(get(row, "gender") ? { gender: get(row, "gender") } : {}),
          ...(get(row, "userType", "user_type")
            ? { userType: get(row, "userType", "user_type") }
            : {}),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  if (user && accountName) {
    await UserAccount.findOneAndUpdate(
      { userId: user._id, accountName },
      { $setOnInsert: { userId: user._id, accountName } },
      { upsert: true, new: true },
    );
  }

  let lob;
  if (categoryName) {
    lob = await LOB.findOneAndUpdate(
      { categoryName },
      { $setOnInsert: { categoryName } },
      { upsert: true, new: true },
    );
  }
  let carrier;
  if (companyName) {
    carrier = await Carrier.findOneAndUpdate(
      { companyName },
      { $setOnInsert: { companyName } },
      { upsert: true, new: true },
    );
  }
  if (policyNumber) {
    const account =
      user && accountName
        ? await UserAccount.findOne({ userId: user._id, accountName })
        : null;
    await Policy.findOneAndUpdate(
      { policyNumber },
      {
        $set: {
          ...(parseDate(get(row, "policy_start_date", "policyStartDate"))
            ? {
                policyStartDate: parseDate(
                  get(row, "policy_start_date", "policyStartDate"),
                ),
              }
            : {}),
          ...(parseDate(get(row, "policy_end_date", "policyEndDate"))
            ? {
                policyEndDate: parseDate(
                  get(row, "policy_end_date", "policyEndDate"),
                ),
              }
            : {}),
          ...(user ? { userId: user._id } : {}),
          ...(lob ? { categoryId: lob._id } : {}),
          ...(carrier ? { carrierId: carrier._id } : {}),
          ...(agent ? { agentId: agent._id } : {}),
          ...(account ? { accountId: account._id } : {}),
        },
        $setOnInsert: { policyNumber },
      },
      { upsert: true, new: true },
    );
    counts.policies++;
  }
  counts.rows++;
}

async function main() {
  const connection = await mongoose.connect(workerData.mongoUri);
  try {
    const workbook = XLSX.readFile(workerData.filePath, { cellDates: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json(sheet, { defval: "" });
    const counts = { rows: 0, policies: 0, failed: 0, errors: [] };
    for (let i = 0; i < rows.length; i++) {
      try {
        await upsertRow(rows[i], counts);
      } catch (error) {
        counts.failed++;
        if (counts.errors.length < 20)
          counts.errors.push({ row: i + 2, message: error.message });
      }
      if ((i + 1) % 100 === 0)
        parentPort.postMessage({
          type: "progress",
          processed: i + 1,
          total: rows.length,
        });
    }
    parentPort.postMessage({ type: "done", ...counts });
  } finally {
    await connection.disconnect();
  }
}
main().catch((error) => {
  parentPort.postMessage({ type: "error", message: error.message });
  process.exitCode = 1;
});
