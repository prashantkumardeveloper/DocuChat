import mongoose, { Schema, type Document as MongooseDocument, type Model, type Types } from "mongoose";

export type DocumentStatus = "uploading" | "processing" | "ready" | "failed";
export type StorageProviderType = "vercel-blob" | "gridfs";

export interface IDocumentRecord extends MongooseDocument {
  userId: Types.ObjectId;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageProvider: StorageProviderType;
  storageKey: string;
  category: string;
  tags: string[];
  pageCount: number;
  chunkCount: number;
  status: DocumentStatus;
  errorMessage?: string;
  excerpt: string;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentSchema = new Schema<IDocumentRecord>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    mimeType: {
      type: String,
      required: true,
      default: "application/pdf",
    },
    fileSize: {
      type: Number,
      required: true,
      min: 1,
    },
    storageProvider: {
      type: String,
      enum: ["vercel-blob", "gridfs"],
      required: true,
    },
    storageKey: {
      type: String,
      required: true,
    },
    category: {
      type: String,
      default: "General",
      trim: true,
      maxlength: 40,
    },
    tags: {
      type: [String],
      default: [],
    },
    pageCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    chunkCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ["uploading", "processing", "ready", "failed"],
      default: "processing",
      index: true,
    },
    errorMessage: {
      type: String,
      default: undefined,
    },
    excerpt: {
      type: String,
      default: "",
      maxlength: 400,
    },
  },
  {
    timestamps: true,
  }
);

DocumentSchema.index({ userId: 1, createdAt: -1 });

export const DocumentModel: Model<IDocumentRecord> =
  mongoose.models.Document ||
  mongoose.model<IDocumentRecord>("Document", DocumentSchema);
