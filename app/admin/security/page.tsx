import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/authz";
import { ALERT_THRESHOLD, EVENT_LABELS, getSecurityStats, SUSPICIOUS } from "@/lib/security-log";

export const metadata: Metadata = { title: "보안 이벤트" };

const timeFmt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

const CARDS = ["login_failed", "rate_limited", "invalid_input", "access_denied", "login_success", "admin_action"] as const;

export default async function AdminSecurityPage() {
  await requireAdmin();
  const stats = await getSecurityStats();
  const alert = stats.suspiciousLastHour >= ALERT_THRESHOLD;
  const max = Math.max(1, ...stats.daily.map((d) => d.total));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link href="/admin" className="text-sm text-muted hover:text-foreground">← 관리자</Link>
        <h1 className="mt-2 text-3xl font-bold">보안 이벤트</h1>
        <p className="mt-1 text-sm text-muted">
          OWASP A09 — 로그인 실패·요청 차단·비정상 입력·관리자 작업을 기록합니다. IP는 해시로만 저장되고 30일 뒤 자동 삭제됩니다.
        </p>
      </div>

      <div
        role="status"
        className={`rounded-lg border px-4 py-3 text-sm ${
          alert
            ? "border-red-400/50 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300"
            : "border-line bg-card text-muted"
        }`}
      >
        {alert ? "⚠ 경고: " : "● 정상: "}최근 1시간 의심 이벤트 <b className="font-mono">{stats.suspiciousLastHour}</b>건
        (경고 기준 {ALERT_THRESHOLD}건 이상)
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">최근 24시간</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {CARDS.map((type) => (
            <div key={type} className="rounded-lg border border-line bg-card p-4">
              <div className="text-xs text-muted">{EVENT_LABELS[type]}</div>
              <div className={`mt-1 font-mono text-2xl font-semibold ${SUSPICIOUS.includes(type) && stats.last24h[type] > 0 ? "text-red-500" : ""}`}>
                {stats.last24h[type]}
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="grid gap-8 md:grid-cols-[2fr_1fr]">
        <section>
          <h2 className="mb-3 text-lg font-semibold">최근 7일</h2>
          {/* CSP가 인라인 style 속성을 막으므로 막대 높이는 SVG 속성으로 지정 */}
          <svg viewBox="0 0 350 150" className="w-full rounded-lg border border-line bg-card" role="img" aria-label="최근 7일 일별 보안 이벤트 수">
            {stats.daily.map((d, i) => {
              const x = 15 + i * 48;
              const h = (d.total / max) * 100;
              const hs = d.total ? (d.suspicious / d.total) * h : 0;
              return (
                <g key={d.day}>
                  <rect x={x} y={120 - h} width={30} height={h - hs} rx={2} className="fill-accent/70" />
                  <rect x={x} y={120 - hs} width={30} height={hs} className="fill-red-500/80" />
                  <text x={x + 15} y={114 - h} textAnchor="middle" className="fill-muted font-mono text-[9px]">{d.total}</text>
                  <text x={x + 15} y={138} textAnchor="middle" className="fill-muted font-mono text-[9px]">{d.day.replace("-", "/")}</text>
                </g>
              );
            })}
          </svg>
          <p className="mt-2 text-xs text-muted">
            <span className="mr-1 inline-block size-2 rounded-sm bg-red-500/80" />의심 이벤트
            <span className="ml-3 mr-1 inline-block size-2 rounded-sm bg-accent/70" />그 외
          </p>
        </section>

        <section>
          <h2 className="mb-3 text-lg font-semibold">의심 접속원 Top 5 (24h)</h2>
          {stats.topActors.length === 0 ? (
            <p className="rounded-lg border border-line bg-card p-4 text-sm text-muted">없음</p>
          ) : (
            <ul className="rounded-lg border border-line bg-card text-sm">
              {stats.topActors.map((a) => (
                <li key={a.actor} className="flex justify-between border-b border-line px-4 py-2 last:border-0">
                  <code className="font-mono text-xs">{a.actor}</code>
                  <span className="font-mono">{a.count}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-2 text-xs text-muted">IP 해시 앞 12자리</p>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">최근 이벤트 50건</h2>
        <div className="overflow-x-auto rounded-lg border border-line bg-card">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">시각</th>
                <th className="px-4 py-2 font-medium">종류</th>
                <th className="px-4 py-2 font-medium">계정</th>
                <th className="px-4 py-2 font-medium">접속원</th>
                <th className="px-4 py-2 font-medium">내용</th>
              </tr>
            </thead>
            <tbody>
              {stats.recent.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-muted">기록된 이벤트가 없습니다.</td>
                </tr>
              )}
              {stats.recent.map((e) => (
                <tr key={e.id} className="border-b border-line last:border-0">
                  <td className="whitespace-nowrap px-4 py-2 font-mono text-xs text-muted">{timeFmt.format(e.createdAt)}</td>
                  <td className={`whitespace-nowrap px-4 py-2 ${SUSPICIOUS.includes(e.type) ? "text-red-500" : ""}`}>
                    {EVENT_LABELS[e.type] ?? e.type}
                  </td>
                  <td className="px-4 py-2 font-mono text-xs">{e.user || "—"}</td>
                  <td className="px-4 py-2 font-mono text-xs text-muted">{e.actor || "—"}</td>
                  <td className="px-4 py-2 text-xs text-muted">{e.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
