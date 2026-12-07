import type { Metadata } from "next";

export const metadata: Metadata = { title: "Security" };

type Item = { measure: string; detail: string; where: string };
type Group = { id: string; area: string; threat: string; items: Item[] };

// OWASP Top 10 (2025) 항목별로 이 사이트에 실제 적용한 보안 조치 — 코드 위치까지 함께 표시
const groups: Group[] = [
  {
    id: "A01",
    area: "접근 제어 실패",
    threat: "권한 없는 관리 기능 사용, 남의 데이터 조작",
    items: [
      { measure: "관리자 확인", detail: "ADMIN_EMAIL 계정만 /admin 접근, 화면과 Server Action 양쪽에서 검사", where: "lib/authz.ts" },
      { measure: "본인 글만 삭제", detail: "DB 삭제 조건에 작성자 id를 포함 (다른 글 id를 보내도 삭제 안 됨)", where: "lib/guestbook.ts" },
      { measure: "CSRF 방어", detail: "Server Action의 Origin 검사 + 세션 쿠키 SameSite=Lax", where: "Next.js · Auth.js" },
    ],
  },
  {
    id: "A02",
    area: "보안 설정 오류",
    threat: "클릭재킹, 기술 정보 노출",
    items: [
      { measure: "보안 헤더", detail: "X-Frame-Options, nosniff, Referrer-Policy, Permissions-Policy, HSTS", where: "next.config.ts" },
      { measure: "기술 노출 최소화", detail: "X-Powered-By 헤더 제거", where: "next.config.ts" },
      { measure: "세션 쿠키 속성", detail: "HttpOnly · Secure · SameSite=Lax (스크립트로 읽을 수 없음)", where: "Auth.js" },
      { measure: "검색 노출 제한", detail: "robots.txt로 관리자·계정·인증 경로를 수집 대상에서 제외", where: "app/robots.ts" },
    ],
  },
  {
    id: "A03",
    area: "소프트웨어 공급망 실패",
    threat: "취약한 라이브러리 사용",
    items: [
      { measure: "의존성 취약점 패치", detail: "npm audit으로 확인한 Next.js·Mongoose 취약점을 패치 버전으로 업데이트 (0건)", where: "package.json" },
      { measure: "자동 업데이트 PR", detail: "Dependabot이 매주 npm·GitHub Actions 업데이트를 PR로 생성", where: ".github/dependabot.yml" },
      { measure: "CI 취약점 검사", detail: "push마다 npm audit(moderate 이상 실패) + CodeQL 정적 분석", where: ".github/workflows" },
    ],
  },
  {
    id: "A04",
    area: "암호화 실패",
    threat: "비밀번호·개인정보 평문 저장",
    items: [
      { measure: "비밀번호 해싱", detail: "bcrypt(salt rounds 10)로 해시만 저장", where: "lib/users.ts" },
      { measure: "IP 원본 미저장", detail: "비밀값을 섞은 SHA-256 해시로만 저장, 기간 지나면 자동 삭제(TTL)", where: "lib/request-security.ts" },
      { measure: "전송 구간 암호화", detail: "HTTPS 강제(HSTS 2년), 세션은 서명·암호화된 JWT", where: "next.config.ts · Auth.js" },
    ],
  },
  {
    id: "A05",
    area: "인젝션",
    threat: "NoSQL 인젝션, XSS",
    items: [
      { measure: "NoSQL 인젝션 방어", detail: "Mongoose sanitizeFilter로 {\"$ne\": \"\"} 같은 연산자 입력을 값으로만 비교", where: "lib/mongodb.ts" },
      { measure: "서버 측 입력 검증", detail: "zod 스키마로 타입·형식·길이 검사 (객체·배열 입력 거부)", where: "lib/validation.ts" },
      { measure: "자동 이스케이프", detail: "React가 사용자 입력을 문자열로 출력", where: "app/guestbook" },
      { measure: "CSP (nonce)", detail: "요청마다 새 nonce, nonce 없는 스크립트·인라인 스타일은 실행 안 됨", where: "proxy.ts" },
      { measure: "링크 스킴 제한", detail: "http(s) 주소만 저장, javascript: 링크 차단", where: "lib/validation.ts" },
      { measure: "이미지·쿠키 값 제한", detail: "스크린샷은 /screenshots/ 경로만, 테마 쿠키는 허용된 3개 값만 사용", where: "lib/validation.ts · lib/theme.ts" },
    ],
  },
  {
    id: "A06",
    area: "안전하지 않은 설계",
    threat: "기능 남용, 수치 조작",
    items: [
      { measure: "요청 제한", detail: "로그인 IP당 1분 10회 · 가입 1분 5회/하루 10회 · 방명록 1분 5회", where: "lib/rate-limit.ts" },
      { measure: "서버리스 대응", detail: "인스턴스끼리 메모리를 공유하지 않으므로 횟수를 MongoDB에 기록", where: "lib/rate-limit.ts" },
      { measure: "조회수 조작 방지", detail: "같은 방문자는 24시간에 한 번만 반영", where: "lib/projects.ts" },
    ],
  },
  {
    id: "A07",
    area: "인증 실패",
    threat: "무차별 대입, 계정 존재 여부 노출, 세션 탈취 후 유지",
    items: [
      { measure: "실패 메시지 통일", detail: "이메일 없음 / 비밀번호 틀림을 구분하지 않음", where: "auth.ts · app/login" },
      { measure: "응답 시간 균일화", detail: "없는 이메일도 더미 해시와 bcrypt 비교를 수행", where: "auth.ts" },
      { measure: "비밀번호 변경", detail: "현재 비밀번호 재확인, 10분 5회 제한, 8~72자", where: "app/account" },
      { measure: "회원 탈퇴", detail: "비밀번호 재확인 + '탈퇴' 입력, 계정과 방명록 글 함께 삭제", where: "app/account" },
      { measure: "기존 세션 무효화", detail: "비밀번호를 바꾸면 그 이전에 발급된 모든 세션이 로그아웃됨 (다른 기기는 30초 이내)", where: "auth.ts" },
    ],
  },
  {
    id: "A08",
    area: "소프트웨어·데이터 무결성 실패",
    threat: "변조된 패키지 설치",
    items: [
      { measure: "잠금 파일 설치", detail: "CI에서 npm ci로 package-lock.json의 무결성 해시와 일치할 때만 설치", where: ".github/workflows" },
      { measure: "패키지 서명 검증", detail: "npm audit signatures로 레지스트리 서명 확인", where: ".github/workflows" },
    ],
  },
  {
    id: "A09",
    area: "보안 로깅·알림 실패",
    threat: "공격을 당해도 모름",
    items: [
      { measure: "보안 이벤트 기록", detail: "로그인 성공·실패, 요청 차단, 비정상 입력, 권한 없는 접근, 관리자 작업", where: "lib/security-log.ts" },
      { measure: "관리자 대시보드", detail: "24시간 집계 · 7일 추이 · 의심 접속원 Top 5 · 최근 50건", where: "app/admin/security" },
      { measure: "경고 표시", detail: "1시간 안에 의심 이벤트 20건 이상이면 경고", where: "app/admin/security" },
      { measure: "로그 개인정보 보호", detail: "이메일은 마스킹, IP는 해시, 30일 뒤 자동 삭제", where: "models/SecurityEvent.ts" },
    ],
  },
  {
    id: "A10",
    area: "예외 상황 처리 실수",
    threat: "에러로 내부 정보 노출, 예외 시 보안 우회",
    items: [
      { measure: "에러 정보 숨김", detail: "사용자에게는 일반 문구만, 상세 내용은 서버 로그로", where: "app/error.tsx" },
      { measure: "안전한 실패", detail: "요청 제한 DB 오류 시 로그인을 허용하지 않고 실패 처리", where: "auth.ts" },
      { measure: "로그 실패 격리", detail: "로그 기록이 실패해도 본 기능은 그대로 동작", where: "lib/security-log.ts" },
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
          OWASP Top 10 (2025) 10개 항목 기준으로 이 포트폴리오 사이트에 직접 적용한 보안 조치 {total}가지입니다.
          화이트햇 스쿨 상호 보안 검증에서 다룬 취약점 유형을 참고해 미리 막아두었습니다.
        </p>
      </div>

      <nav aria-label="OWASP 항목" className="flex flex-wrap gap-1.5">
        {groups.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="rounded-md border border-line px-2 py-1 font-mono text-xs text-muted hover:border-accent hover:text-accent">
            {g.id}
          </a>
        ))}
      </nav>

      {groups.map((group) => (
        <section key={group.id} id={group.id} className="scroll-mt-20">
          <h2 className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b border-line pb-3 text-xl font-semibold">
            <span className="section-no">{group.id}</span>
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
