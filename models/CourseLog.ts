import { Schema, model, models } from "mongoose";

// 강의 실습 주차별 기록
const courseLogSchema = new Schema(
  {
    week: { type: Number, required: true, min: 0, max: 30 },
    title: { type: String, required: true, trim: true, maxlength: 100 },
    date: { type: String, default: "", trim: true }, // "2026.10.01" 형식 자유 입력
    summary: { type: String, default: "" },
    topics: { type: [String], default: [] },
    link: { type: String, default: "", trim: true }, // 실습 커밋·PR 주소 (http(s)만)
  },
  { timestamps: true }
);

export const CourseLogModel = models.CourseLog || model("CourseLog", courseLogSchema);
