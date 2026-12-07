import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-security";
import { logSecurityEvent, maskEmail } from "@/lib/security-log";
import { loginSchema } from "@/lib/validation";
import { User } from "@/models/User";

// 요청 제한에 걸렸을 때만 다른 코드로 알려줌 (계정 존재 여부와는 무관한 정보)
class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

// 없는 이메일일 때도 같은 bcrypt 비교를 수행해서 응답 시간으로 계정 존재 여부를 알 수 없게 함
let dummyHash: string | undefined;
function getDummyHash() {
  dummyHash ??= bcrypt.hashSync("timing-equalizer-not-a-real-password", 10);
  return dummyHash;
}

// 세션 검증 결과를 짧게 캐시 — 페이지마다 DB를 매번 조회하지 않도록 (최대 30초 지연)
const SESSION_CHECK_TTL = 30_000;
const sessionCheckCache = new Map<string, { at: number; changedAt: number; exists: boolean }>();

async function passwordChangedAt(userId: string): Promise<{ exists: boolean; changedAt: number }> {
  const cached = sessionCheckCache.get(userId);
  if (cached && Date.now() - cached.at < SESSION_CHECK_TTL) return cached;

  await connectDB();
  const user = await User.findById(userId, { passwordChangedAt: 1 }).lean<{ passwordChangedAt?: Date }>();
  const result = { at: Date.now(), exists: Boolean(user), changedAt: user?.passwordChangedAt?.getTime() ?? 0 };
  sessionCheckCache.set(userId, result);
  return result;
}

export function forgetSessionCheck(userId: string) {
  sessionCheckCache.delete(userId);
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      credentials: {
        email: { label: "이메일", type: "email" },
        password: { label: "비밀번호", type: "password" },
      },
      // 폼(Server Action)과 /api/auth/callback/credentials 직접 호출 모두 여기를 거침
      async authorize(credentials, request) {
        const ip = clientIp(request.headers);
        const attempted = maskEmail(credentials?.email);

        if (!(await rateLimit("login", ip))) {
          await logSecurityEvent({ type: "rate_limited", ip, user: attempted, detail: "login" });
          throw new RateLimited(); // ⓪ 요청 제한
        }

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          // 문자열이 아닌 값({"$ne": ""} 같은 연산자 객체 등)도 여기서 걸러짐 (A05)
          await logSecurityEvent({ type: "invalid_input", ip, detail: "login" });
          return null; // ① 입력값 검증
        }
        const { email, password } = parsed.data;

        await connectDB();
        const user = await User.findOne({ email });
        if (!user) {
          await bcrypt.compare(password, getDummyHash()); // ② 없는 이메일 — 시간 맞추기용 비교
          await logSecurityEvent({ type: "login_failed", ip, user: maskEmail(email), detail: "unknown account" });
          return null;
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) {
          await logSecurityEvent({ type: "login_failed", ip, user: maskEmail(email), detail: "wrong password" });
          return null; // ③ 비밀번호 불일치 — ②와 같은 응답
        }

        await logSecurityEvent({ type: "login_success", ip, user: maskEmail(email) });
        return { id: String(user._id), name: user.name, email: user.email }; // ④ 세션에 담길 값
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user?.id) {
        token.id = user.id;
        token.authAt = Date.now(); // 로그인 시각
        return token;
      }
      // 비밀번호가 바뀌었거나 계정이 삭제됐으면 그 이전에 발급된 세션은 무효 (A07)
      if (typeof token.id === "string") {
        const { exists, changedAt } = await passwordChangedAt(token.id);
        const authAt = typeof token.authAt === "number" ? token.authAt : 0;
        if (!exists || changedAt > authAt) return null;
      }
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.id === "string") session.user.id = token.id;
      return session;
    },
  },
});
