// SecureCommerce 팀 프로젝트 추가 + 기존 프로젝트에 스크린샷 연결 (1회성 마이그레이션)
// 실행: node --env-file=.env.local scripts/add-team-project.mjs   (여러 번 실행해도 안전)
import mongoose from "mongoose";
import { seedProjects, teamProject } from "../lib/seed-data.ts";

await mongoose.connect(process.env.MONGODB_URI);
const projects = mongoose.connection.db.collection("projects");
const oid = (id) => new mongoose.Types.ObjectId(id);
const now = new Date();

const { _id, ...project } = teamProject;
const added = await projects.updateOne(
  { _id: oid(_id) },
  { $setOnInsert: { ...project, views: 0, createdAt: now, updatedAt: now } },
  { upsert: true }
);
console.log("SecureCommerce:", added.upsertedCount ? "추가됨" : "이미 있음");

// 스크린샷이 아직 없는 기존 프로젝트에만 기본 스크린샷 연결 (관리자가 바꾼 값은 유지)
for (const p of seedProjects) {
  if (!p.images?.length) continue;
  const r = await projects.updateOne(
    { _id: oid(p._id), $or: [{ images: { $exists: false } }, { images: { $size: 0 } }] },
    { $set: { images: p.images } }
  );
  console.log(p.title, "→", r.modifiedCount ? "스크린샷 연결" : "변경 없음");
}

await mongoose.disconnect();
