import type { MetadataRoute } from "next";

// 관리자·계정·인증 경로는 검색엔진 수집 제외
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/account", "/api/", "/login", "/register"] },
    sitemap: "https://portfolio-92513120.vercel.app/sitemap.xml",
  };
}
