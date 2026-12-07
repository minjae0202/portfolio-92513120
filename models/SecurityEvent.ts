import { Schema, model, models } from "mongoose";

// OWASP A09 — 보안 이벤트 로그. 30일 뒤 TTL 인덱스로 자동 삭제
export const SECURITY_EVENT_TYPES = [
  "login_success",
  "login_failed",
  "rate_limited",
  "invalid_input",
  "register",
  "password_changed",
  "password_change_failed",
  "account_deleted",
  "access_denied",
  "admin_action",
] as const;

const securityEventSchema = new Schema({
  type: { type: String, enum: SECURITY_EVENT_TYPES, required: true, index: true },
  actor: { type: String, default: "" }, // IP 해시 (원본 IP 미저장)
  user: { type: String, default: "" }, // 마스킹된 이메일 또는 사용자 id
  detail: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 30 },
});

export const SecurityEventModel = models.SecurityEvent || model("SecurityEvent", securityEventSchema);
