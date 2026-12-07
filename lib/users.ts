import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { GuestbookEntryModel } from "@/models/GuestbookEntry";
import { User } from "@/models/User";

const SALT_ROUNDS = 10;

export async function createUser(input: { name: string; email: string; password: string }) {
  await connectDB();
  const existing = await User.findOne({ email: input.email });
  if (existing) throw new Error("이미 가입된 이메일입니다.");

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const user = await User.create({ name: input.name, email: input.email, passwordHash });
  return { id: String(user._id), name: user.name as string, email: user.email as string }; // password 없음!
}

// 현재 비밀번호를 다시 확인한 뒤에만 변경. passwordChangedAt을 갱신해 기존 세션을 모두 무효화
export async function changePassword(
  userId: string,
  current: string,
  next: string
): Promise<"ok" | "wrong"> {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) return "wrong";
  if (!(await bcrypt.compare(current, user.passwordHash))) return "wrong";

  user.passwordHash = await bcrypt.hash(next, SALT_ROUNDS);
  user.passwordChangedAt = new Date();
  await user.save();
  return "ok";
}

// 회원 탈퇴: 비밀번호 재확인 후 계정과 작성한 방명록 글을 함께 삭제
export async function deleteAccount(userId: string, password: string): Promise<"ok" | "wrong"> {
  await connectDB();
  const user = await User.findById(userId);
  if (!user) return "wrong";
  if (!(await bcrypt.compare(password, user.passwordHash))) return "wrong";

  await GuestbookEntryModel.deleteMany({ userId });
  await User.deleteOne({ _id: userId });
  return "ok";
}
