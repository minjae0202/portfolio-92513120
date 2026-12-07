// OWASP A05 — NoSQL 인젝션 시연: 공격 입력 {"$ne": ""}를 그대로 쿼리 조건에 넣었을 때
// sanitizeFilter가 꺼져 있으면 아무 계정이나 조회되고, 켜져 있으면 값 비교로 바뀌어 조회되지 않는다.
// 실행: node --env-file=.env.local scripts/nosql-injection-test.mjs
import mongoose from "mongoose";

await mongoose.connect(process.env.MONGODB_URI);
const User = mongoose.model("User", new mongoose.Schema({ email: String }), "users");
const attack = { email: { $ne: "" } }; // 공격자가 로그인 폼에 JSON으로 보낸 값

mongoose.set("sanitizeFilter", false);
console.log("sanitizeFilter OFF →", (await User.findOne(attack).lean()) ? "계정이 조회됨 (취약)" : "조회 안 됨");

mongoose.set("sanitizeFilter", true); // lib/mongodb.ts 설정
try {
  const found = await User.findOne(attack).lean();
  console.log("sanitizeFilter ON  →", found ? "계정이 조회됨 (취약)" : "조회 안 됨 (차단)");
} catch (err) {
  // {"$eq": {"$ne": ""}}로 바뀐 뒤 문자열 필드에 객체를 넣을 수 없어 쿼리 자체가 거부됨
  console.log("sanitizeFilter ON  → 쿼리 거부됨 (차단):", err.name);
}

await mongoose.disconnect();
