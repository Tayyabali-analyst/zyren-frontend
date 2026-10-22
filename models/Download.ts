import mongoose, { Schema, type InferSchemaType } from "mongoose";

const downloadSchema = new Schema(
  {
    url: { type: String, required: true },
    platform: { type: String, required: true },
    status: { type: String, enum: ["requested", "success", "failed"], required: true },
    title: { type: String },
    errorCode: { type: String },
    ipHash: { type: String, required: true, index: true },
    createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
  },
  { versionKey: false },
);

export type DownloadDocument = InferSchemaType<typeof downloadSchema>;
export const Download =
  mongoose.models.Download ?? mongoose.model("Download", downloadSchema);
