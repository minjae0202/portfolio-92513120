import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/mongodb";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-security";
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
        if (!(await rateLimit("login", clientIp(request.headers)))) throw new RateLimited(); // ⓪ 요청 제한

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null; // ① 입력값 검증
        const { email, password } = parsed.data;

        await connectDB();
        const user = await User.findOne({ email });
        if (!user) {
          await bcrypt.compare(password, getDummyHash()); // ② 없는 이메일 — 시간 맞추기용 비교
          return null;
        }

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null; // ③ 비밀번호 불일치 — ②와 같은 응답

        return { id: String(user._id), name: user.name, email: user.email }; // ④ 세션에 담길 값
      },
    }),
  ],
  callbacks: {
    jwt({ token, user }) {
      if (user?.id) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (session.user && typeof token.id === "string") session.user.id = token.id;
      return session;
    },
  },
});
