import type { MetadataRoute } from "next";
import { getProjects } from "@/lib/projects";

const BASE = "https://portfolio-92513120.vercel.app";

// 공개 페이지만 포함 (관리자·계정·로그인 화면 제외)
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const projects = await getProjects().catch(() => []);
  const pages = ["", "/about", "/projects", "/course", "/guestbook", "/security"].map((path) => ({
    url: `${BASE}${path}`,
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));
  return [...pages, ...projects.map((p) => ({ url: `${BASE}/projects/${p.id}`, changeFrequency: "monthly" as const, priority: 0.6 }))];
}
