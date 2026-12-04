import mongoose, { Schema, type Document as MongooseDocument, type Model, type Types } from "mongoose";

export interface ICitation {
  documentId: string;
  documentTitle: string;
  pageNumber: number;
  chunkIndex: number;
  score: number;
  excerpt: string;
}

export interface IMessage extends MongooseDocument {
  conversationId: Types.ObjectId;
  userId: Types.ObjectId;
  role: "user" | "assistant";
  content: string;
  citations: ICitation[];
  isGrounded: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const CitationSchema = new Schema<ICitation>(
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

const MessageSchema = new Schema<IMessage>(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ["user", "assistant"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    citations: {
      type: [CitationSchema],
      default: [],
    },
    isGrounded: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

MessageSchema.index({ conversationId: 1, createdAt: 1 });

export const MessageModel: Model<IMessage> =
  mongoose.models.Message ||
  mongoose.model<IMessage>("Message", MessageSchema);
