import { connectDB } from "@/lib/mongodb";
import { hashIdentifier } from "@/lib/request-security";
import { RateLimitModel } from "@/models/RateLimit";

type Rule = { limit: number; windowSec: number };

// 서버리스(Vercel)는 요청마다 다른 인스턴스가 받을 수 있어서 메모리 대신 MongoDB에 횟수를 기록
export const RATE_LIMITS = {
  login: [{ limit: 10, windowSec: 60 }], // IP당 분당 10회
  register: [
    { limit: 5, windowSec: 60 }, // IP당 분당 5회
    { limit: 10, windowSec: 60 * 60 * 24 }, // IP당 하루 10회
  ],
  guestbook: [{ limit: 5, windowSec: 60 }], // 사용자당 분당 5회
  password: [{ limit: 5, windowSec: 600 }], // 사용자당 10분에 5회 (현재 비밀번호 대입 방지)
} satisfies Record<string, Rule[]>;

async function hit(key: string, rule: Rule): Promise<boolean> {
  const window = Math.floor(Date.now() / 1000 / rule.windowSec);
  const id = `${key}:${rule.windowSec}:${window}`;
  const expiresAt = new Date((window + 1) * rule.windowSec * 1000);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const doc = await RateLimitModel.findOneAndUpdate(
        { _id: id },
        { $inc: { count: 1 }, $setOnInsert: { expiresAt } },
        { upsert: true, returnDocument: "after" }
      ).lean<{ count: number }>();
      return (doc?.count ?? 0) <= rule.limit;
    } catch (err) {
      // 같은 시간창 첫 요청 두 개가 동시에 upsert하면 중복 키 에러 → 한 번 재시도
      if ((err as { code?: number }).code !== 11000 || attempt === 1) throw err;
    }
  }
  return true;
}

// 모든 규칙을 통과해야 허용. 식별자(IP·사용자 id)는 해시로만 저장
export async function rateLimit(name: keyof typeof RATE_LIMITS, identifier: string): Promise<boolean> {
  await connectDB();
  const key = `${name}:${hashIdentifier(identifier)}`;
  const results = await Promise.all(RATE_LIMITS[name].map((rule) => hit(key, rule)));
  return results.every(Boolean);
}
