import { Schema, model, models } from "mongoose";

// _id = "이름:식별자해시:시간창번호" — 시간창이 끝나면 TTL 인덱스로 자동 삭제
const rateLimitSchema = new Schema({
  _id: { type: String },
  count: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const RateLimitModel = models.RateLimit || model("RateLimit", rateLimitSchema);
