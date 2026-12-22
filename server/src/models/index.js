import mongoose from "mongoose";

const { Schema, model } = mongoose;
const opts = { timestamps: true };

export const Agent = model(
  "Agent",
  new Schema(
    {
      agentName: { type: String, required: true, unique: true, trim: true },
    },
    opts,
  ),
);

export const User = model(
  "User",
  new Schema(
    {
      firstName: { type: String, trim: true, index: true },
      dob: Date,
      address: String,
      phone: String,
      state: String,
      zip: String,
      email: { type: String, trim: true, lowercase: true, index: true },
      gender: String,
      userType: String,
    },
    opts,
  ),
);

export const UserAccount = model(
  "UserAccount",
  new Schema(
    {
      accountName: { type: String, required: true, trim: true },
      userId: { type: Schema.Types.ObjectId, ref: "User", required: true },
    },
    opts,
  ),
);

export const LOB = model(
  "LOB",
  new Schema(
    {
      categoryName: { type: String, required: true, unique: true, trim: true },
    },
    opts,
  ),
);

export const Carrier = model(
  "Carrier",
  new Schema(
    {
      companyName: { type: String, required: true, unique: true, trim: true },
    },
    opts,
  ),
);

export const Policy = model(
  "Policy",
  new Schema(
    {
      policyNumber: { type: String, required: true, unique: true, trim: true },
      policyStartDate: Date,
      policyEndDate: Date,
      categoryId: { type: Schema.Types.ObjectId, ref: "LOB" },
      carrierId: { type: Schema.Types.ObjectId, ref: "Carrier" },
      userId: { type: Schema.Types.ObjectId, ref: "User", index: true },
      agentId: { type: Schema.Types.ObjectId, ref: "Agent" },
      accountId: { type: Schema.Types.ObjectId, ref: "UserAccount" },
    },
    opts,
  ),
);

export const ScheduledMessage = model(
  "ScheduledMessage",
  new Schema(
    {
      message: { type: String, required: true, trim: true },
      scheduledAt: { type: Date, required: true, index: true },
      status: {
        type: String,
        enum: ["pending", "processed", "failed"],
        default: "pending",
        index: true,
      },
      processedAt: Date,
      error: String,
    },
    opts,
  ),
);

export const Message = model(
  "Message",
  new Schema(
    {
      scheduledMessageId: {
        type: Schema.Types.ObjectId,
        ref: "ScheduledMessage",
        required: true,
        unique: true,
      },
      message: { type: String, required: true },
      insertedAt: { type: Date, default: Date.now },
    },
    opts,
  ),
);
