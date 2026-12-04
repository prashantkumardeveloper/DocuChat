import mongoose, { Schema, type Document as MongooseDocument, type Model, type Types } from "mongoose";
import type { ICitation } from "@/models/Message";

export interface IBookmark extends MongooseDocument {
  userId: Types.ObjectId;
  messageId: Types.ObjectId;
  conversationId: Types.ObjectId;
  question: string;
  answer: string;
  citations: ICitation[];
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

const BookmarkCitationSchema = new Schema<ICitation>(
  {
    documentId: { type: String, required: true },
    documentTitle: { type: String, required: true },
    pageNumber: { type: Number, required: true, min: 1 },
    chunkIndex: { type: Number, required: true, min: 0 },
    score: { type: Number, required: true },
    excerpt: { type: String, required: true },
  },
  { _id: false }
);

const BookmarkSchema = new Schema<IBookmark>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    messageId: {
      type: Schema.Types.ObjectId,
      ref: "Message",
      required: true,
    },
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    question: {
      type: String,
      required: true,
      trim: true,
    },
    answer: {
      type: String,
      required: true,
    },
    citations: {
      type: [BookmarkCitationSchema],
      default: [],
    },
    note: {
      type: String,
      default: "",
      maxlength: 300,
    },
  },
  {
    timestamps: true,
  }
);

BookmarkSchema.index({ userId: 1, messageId: 1 }, { unique: true });

export const BookmarkModel: Model<IBookmark> =
  mongoose.models.Bookmark ||
  mongoose.model<IBookmark>("Bookmark", BookmarkSchema);
