import mongoose, { Schema, type Document as MongooseDocument, type Model, type Types } from "mongoose";

export interface IDocumentChunk extends MongooseDocument {
  documentId: Types.ObjectId;
  userId: Types.ObjectId;
  documentTitle: string;
  pageNumber: number;
  chunkIndex: number;
  content: string;
  tokenEstimate: number;
  embedding: number[];
  embeddingModel: string;
  createdAt: Date;
  updatedAt: Date;
}

const DocumentChunkSchema = new Schema<IDocumentChunk>(
  {
    documentId: {
      type: Schema.Types.ObjectId,
      ref: "Document",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    documentTitle: {
      type: String,
      required: true,
      trim: true,
    },
    pageNumber: {
      type: Number,
      required: true,
      min: 1,
    },
    chunkIndex: {
      type: Number,
      required: true,
      min: 0,
    },
    content: {
      type: String,
      required: true,
    },
    tokenEstimate: {
      type: Number,
      default: 0,
    },
    embedding: {
      type: [Number],
      required: true,
    },
    embeddingModel: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

DocumentChunkSchema.index({ userId: 1, documentId: 1, chunkIndex: 1 });

export const DocumentChunkModel: Model<IDocumentChunk> =
  mongoose.models.DocumentChunk ||
  mongoose.model<IDocumentChunk>("DocumentChunk", DocumentChunkSchema);
