import { trusted } from "mongoose";
import { connectDB } from "@/lib/mongodb";
import { hashIdentifier } from "@/lib/request-security";
import { SECURITY_EVENT_TYPES, SecurityEventModel } from "@/models/SecurityEvent";

export type SecurityEventType = (typeof SECURITY_EVENT_TYPES)[number];

export const EVENT_LABELS: Record<SecurityEventType, string> = {
  login_success: "로그인 성공",
  login_failed: "로그인 실패",
  rate_limited: "요청 제한 차단",
  invalid_input: "비정상 입력 차단",
  register: "회원가입",
  password_changed: "비밀번호 변경",
  password_change_failed: "비밀번호 변경 실패",
  account_deleted: "회원 탈퇴",
  access_denied: "권한 없는 접근",
  admin_action: "관리자 작업",
};

// 경고 대상 — 공격 시도로 볼 수 있는 이벤트
export const SUSPICIOUS: SecurityEventType[] = [
  "login_failed",
  "rate_limited",
  "invalid_input",
  "password_change_failed",
  "access_denied",
];

// 1시간 안에 의심 이벤트가 이 수 이상이면 관리자 화면에 경고 표시 (A09 Alerting)
export const ALERT_THRESHOLD = 20;

// 이메일은 앞 2글자만 남김: minjae@naver.com → mi****@naver.com
export function maskEmail(email: unknown): string {
  if (typeof email !== "string" || !email.includes("@")) return "";
  const [local, domain] = email.toLowerCase().split("@");
  return `${local.slice(0, 2)}****@${domain}`.slice(0, 80);
}

type LogInput = { type: SecurityEventType; ip?: string; user?: string; detail?: string };

// 로그 기록 실패가 본 기능(로그인 등)을 막지 않도록 에러는 삼키고 서버 로그에만 남김
export async function logSecurityEvent({ type, ip, user, detail }: LogInput): Promise<void> {
  try {
    await connectDB();
    await SecurityEventModel.create({
      type,
      actor: ip ? hashIdentifier(ip).slice(0, 12) : "",
      user: (user ?? "").slice(0, 80),
      detail: (detail ?? "").slice(0, 200),
    });
  } catch (err) {
    console.error("[security-log]", err);
  }
}

export type SecurityEventRow = {
  id: string;
  type: SecurityEventType;
  actor: string;
  user: string;
  detail: string;
  createdAt: Date;
};

export type SecurityStats = {
  last24h: Record<SecurityEventType, number>;
  suspiciousLastHour: number;
  daily: { day: string; total: number; suspicious: number }[];
  topActors: { actor: string; count: number }[];
  recent: SecurityEventRow[];
};

const DAY = 24 * 60 * 60 * 1000;

export async function getSecurityStats(): Promise<SecurityStats> {
  await connectDB();
  const now = Date.now();
  // 전역 sanitizeFilter가 켜져 있어서, 서버가 직접 만든 연산자 조건은 trusted()로 표시
  const since = (ms: number) => ({ createdAt: trusted({ $gte: new Date(now - ms) }) });

  const [byType, suspiciousLastHour, dailyRaw, topActors, recent] = await Promise.all([
    SecurityEventModel.aggregate<{ _id: SecurityEventType; n: number }>([
      { $match: { createdAt: { $gte: new Date(now - DAY) } } },
      { $group: { _id: "$type", n: { $sum: 1 } } },
    ]),
    SecurityEventModel.countDocuments({ ...since(60 * 60 * 1000), type: trusted({ $in: SUSPICIOUS }) }),
    SecurityEventModel.aggregate<{ _id: string; total: number; suspicious: number }>([
      { $match: { createdAt: { $gte: new Date(now - 7 * DAY) } } },
      {
        $group: {
          _id: { $dateToString: { format: "%m-%d", date: "$createdAt", timezone: "Asia/Seoul" } },
          total: { $sum: 1 },
          suspicious: { $sum: { $cond: [{ $in: ["$type", SUSPICIOUS] }, 1, 0] } },
        },
      },
    ]),
    SecurityEventModel.aggregate<{ _id: string; count: number }>([
      { $match: { createdAt: { $gte: new Date(now - DAY) }, type: { $in: SUSPICIOUS }, actor: { $ne: "" } } },
      { $group: { _id: "$actor", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 5 },
    ]),
    SecurityEventModel.find().sort({ createdAt: -1 }).limit(50).lean(),
  ]);

  const last24h = Object.fromEntries(SECURITY_EVENT_TYPES.map((t) => [t, 0])) as Record<SecurityEventType, number>;
  for (const row of byType) last24h[row._id] = row.n;

  // 최근 7일을 빈 날 포함해 순서대로 채움
  const fmt = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", month: "2-digit", day: "2-digit" });
  const daily = Array.from({ length: 7 }, (_, i) => {
    const day = fmt.format(new Date(now - (6 - i) * DAY));
    const hit = dailyRaw.find((d) => d._id === day);
    return { day, total: hit?.total ?? 0, suspicious: hit?.suspicious ?? 0 };
  });

  return {
    last24h,
    suspiciousLastHour,
    daily,
    topActors: topActors.map((a) => ({ actor: a._id, count: a.count })),
    recent: (recent as unknown as (Omit<SecurityEventRow, "id"> & { _id: unknown })[]).map((e) => ({
      id: String(e._id),
      type: e.type,
      actor: e.actor,
      user: e.user,
      detail: e.detail,
      createdAt: e.createdAt,
    })),
  };
}
