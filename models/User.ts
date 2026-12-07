import { Schema, model, models } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    passwordChangedAt: { type: Date }, // 이 시각 이전에 발급된 세션은 무효 (OWASP A07)
  },
  { timestamps: true }
);

export const User = models.User || model("User", userSchema);
