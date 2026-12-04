import mongoose, { Schema, type Document as MongooseDocument, type Model } from "mongoose";

export interface IUserPreferences {
  theme: "light" | "dark" | "system";
  ragTopK: number;
  ragMinSimilarity: number;
  responseStyle: "concise" | "balanced" | "detailed";
}

export interface IUser extends MongooseDocument {
  name: string;
  email: string;
  passwordHash: string;
  title: string;
  bio: string;
  preferences: IUserPreferences;
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    title: {
      type: String,
      default: "Document Researcher",
      trim: true,
      maxlength: 80,
    },
    bio: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    preferences: {
      theme: {
        type: String,
        enum: ["light", "dark", "system"],
        default: "system",
      },
      ragTopK: {
        type: Number,
        default: 6,
        min: 2,
        max: 15,
      },
      ragMinSimilarity: {
        type: Number,
        default: 0.25,
        min: 0.05,
        max: 0.9,
      },
      responseStyle: {
        type: String,
        enum: ["concise", "balanced", "detailed"],
        default: "balanced",
      },
    },
  },
  {
    timestamps: true,
  }
);

export const UserModel: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
