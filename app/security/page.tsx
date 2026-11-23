import type { Metadata } from "next";

export const metadata: Metadata = { title: "Security" };

type Item = { measure: string; detail: string; where: string };
type Group = { area: string; threat: string; items: Item[] };

// 이 사이트에 실제로 적용된 보안 조치 — 코드 위치까지 함께 표시
const groups: Group[] = [
  {
    area: "인증",
    threat: "무차별 대입, 계정 존재 여부 노출",
    items: [
      { measure: "로그인 요청 제한", detail: "IP당 1분에 10회까지, 초과 시 차단", where: "auth.ts · lib/rate-limit.ts" },
      { measure: "회원가입 요청 제한", detail: "IP당 1분 5회 · 하루 10회 (대량 계정 생성 방지)", where: "lib/actions.ts" },
      { measure: "실패 메시지 통일", detail: "이메일 없음 / 비밀번호 틀림을 구분하지 않음", where: "auth.ts · app/login" },
      { measure: "응답 시간 균일화", detail: "없는 이메일도 더미 해시와 bcrypt 비교를 수행", where: "auth.ts" },
      { measure: "비밀번호 해싱", detail: "bcrypt(salt rounds 10)로 해시만 저장, 길이 8~72자", where: "lib/users.ts" },
    ],
  },
  {
    area: "접근 제어",
    threat: "권한 없는 사용자의 관리 기능 사용",
    items: [
      { measure: "관리자 확인", detail: "ADMIN_EMAIL 계정만 /admin 접근, 화면과 Server Action 양쪽에서 검사", where: "lib/authz.ts" },
      { measure: "본인 글만 삭제", detail: "DB 쿼리 조건에 작성자 id를 포함", where: "lib/guestbook.ts" },
    ],
  },
  {
    area: "입력값 · XSS",
    threat: "스크립트 삽입, 잘못된 데이터 저장",
    items: [
      { measure: "서버 측 입력 검증", detail: "zod 스키마로 형식·길이 검사 (브라우저 검증은 우회 가능)", where: "lib/validation.ts" },
      { measure: "링크 스킴 제한", detail: "http(s) 주소만 저장, javascript: 링크 차단", where: "lib/validation.ts" },
      { measure: "자동 이스케이프", detail: "React가 사용자 입력을 문자열로 출력", where: "app/guestbook" },
      { measure: "CSP (nonce)", detail: "요청마다 새 nonce, nonce 없는 스크립트는 실행 안 됨", where: "proxy.ts" },
    ],
  },
  {
    area: "보안 설정",
    threat: "클릭재킹, 정보 노출",
    items: [
      { measure: "보안 헤더", detail: "X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS", where: "next.config.ts" },
      { measure: "기술 노출 최소화", detail: "X-Powered-By 헤더 제거", where: "next.config.ts" },
      { measure: "에러 정보 숨김", detail: "사용자에게는 일반 문구만, 상세 내용은 서버 로그로", where: "app/error.tsx" },
      { measure: "시크릿 분리", detail: "DB 주소·서명 키는 환경변수로만 관리, Git에 올리지 않음", where: ".env.local · Vercel" },
      {
        measure: "의존성 취약점 점검",
        detail: "npm audit으로 확인한 Next.js·Mongoose 취약점을 패치 버전으로 업데이트 (취약점 0건)",
        where: "package.json",
      },
    ],
  },
  {
    area: "비즈니스 로직 · 개인정보",
    threat: "수치 조작, 방문자 정보 과다 수집",
    items: [
      { measure: "조회수 조작 방지", detail: "같은 방문자는 24시간에 한 번만 반영", where: "lib/projects.ts" },
      { measure: "IP 원본 미저장", detail: "요청 제한·조회수 기록에 IP를 해시로만 저장, 기간 지나면 자동 삭제(TTL)", where: "lib/request-security.ts" },
    ],
  },
];

export default function SecurityPage() {
  const total = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="flex flex-col gap-10">
      <div>
        <h1 className="text-3xl font-bold">Security</h1>
        <p className="mt-2 max-w-2xl text-muted">
          이 포트폴리오 사이트에 직접 적용한 보안 조치 {total}가지입니다. 화이트햇 스쿨 상호 보안 검증에서 다룬
          취약점 유형을 참고해 미리 막아두었습니다.
        </p>
      </div>

      {groups.map((group, gi) => (
        <section key={group.area}>
          <h2 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line pb-3 text-xl font-semibold">
            <span className="section-no">{String(gi + 1).padStart(2, "0")}</span>
            {group.area}
            <span className="text-sm font-normal text-muted">{group.threat}</span>
          </h2>
          <ul>
            {group.items.map((item) => (
              <li
                key={item.measure}
                className="grid gap-1 border-b border-dashed border-line py-3 last:border-0 sm:grid-cols-[1.5rem_11rem_1fr_auto] sm:items-baseline sm:gap-4"
              >
                <span className="hidden text-accent sm:inline" aria-hidden>
                  ✓
                </span>
                <span className="font-medium">
                  <span className="text-accent sm:hidden">✓ </span>
                  {item.measure}
                </span>
                <span className="text-sm text-muted">{item.detail}</span>
                <code className="font-mono text-xs text-muted">{item.where}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
