// 관리자(ADMIN_EMAIL) 계정의 비밀번호를 새로 설정한다.
// 실행: node --env-file=.env.local scripts/reset-admin-password.mjs
// 비밀번호는 터미널에서 직접 입력받으며 화면에 표시되지 않고, bcrypt 해시만 DB에 저장된다.
import readline from "node:readline";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";

function askHidden(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.includes(question)) rl.output.write(s);
    };
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write("\n");
      resolve(answer);
    });
  });
}

const email = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();
if (!email || !process.env.MONGODB_URI) {
  console.error(".env.local에 ADMIN_EMAIL, MONGODB_URI가 필요합니다.");
  process.exit(1);
}

const pw1 = await askHidden(`${email} 새 비밀번호 (8~72자): `);
const pw2 = await askHidden("한 번 더 입력: ");
if (pw1 !== pw2) {
  console.error("두 입력이 다릅니다. 변경하지 않았습니다.");
  process.exit(1);
}
if (pw1.length < 8 || pw1.length > 72) {
  console.error("비밀번호는 8~72자여야 합니다. 변경하지 않았습니다.");
  process.exit(1);
}

await mongoose.connect(process.env.MONGODB_URI);
const result = await mongoose.connection.db
  .collection("users")
  .updateOne({ email }, { $set: { passwordHash: await bcrypt.hash(pw1, 10) } });
await mongoose.disconnect();

console.log(result.matchedCount ? "비밀번호를 변경했습니다." : "해당 이메일의 계정이 없습니다.");
