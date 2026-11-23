import { Schema, model, models } from "mongoose";

// _id = "프로젝트id:방문자해시" — 같은 방문자는 24시간 동안 한 번만 조회수에 반영
const projectViewSchema = new Schema({
  _id: { type: String },
  expiresAt: { type: Date, required: true, expires: 0 },
});

export const ProjectViewModel = models.ProjectView || model("ProjectView", projectViewSchema);
