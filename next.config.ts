import type { NextConfig } from "next";

// 모든 응답에 붙는 보안 헤더 (CSP는 요청마다 nonce가 바뀌어서 proxy.ts에서 설정)
const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" }, // 다른 사이트의 iframe 안에 못 띄우게 (클릭재킹 방지)
  { key: "X-Content-Type-Options", value: "nosniff" }, // 파일 형식 추측 금지
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, // 외부로 나갈 때 전체 URL 숨김
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, // 쓰지 않는 브라우저 권한 차단
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }, // HTTPS만 사용
];

const nextConfig: NextConfig = {
  // cacheComponents는 끄고 강의와 같은 캐싱 모델(revalidatePath, loading.tsx)을 사용
  reactCompiler: true,
  poweredByHeader: false, // X-Powered-By: Next.js 헤더 숨김 (사용 기술 노출 최소화)
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
