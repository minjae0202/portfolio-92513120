import type { Metadata } from "next";
import Link from "next/link";
import { getProjects } from "@/lib/projects";
import { ProjectCard } from "@/components/ProjectCard";

export const metadata: Metadata = { title: "Projects" };

export default async function ProjectsPage({ searchParams }: PageProps<"/projects">) {
  const [projects, { tag }] = await Promise.all([getProjects(), searchParams]);

  // 모든 기술 태그를 사용 횟수 순으로 정렬
  const counts = new Map<string, number>();
  for (const p of projects) for (const t of p.techStack) counts.set(t, (counts.get(t) ?? 0) + 1);
  const tags = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([t]) => t);

  // 존재하는 태그일 때만 필터 적용 (임의 문자열은 무시)
  const active = typeof tag === "string" && counts.has(tag) ? tag : undefined;
  const shown = active ? projects.filter((p) => p.techStack.includes(active)) : projects;

  const chip = (selected: boolean) =>
    `rounded-md border px-2 py-1 font-mono text-xs ${
      selected ? "border-accent bg-accent text-on-accent" : "border-line text-muted hover:border-accent hover:text-accent"
    }`;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Projects</h1>
        <p className="mt-1 text-muted">
          {active ? `#${active} — ${shown.length}개 / 전체 ${projects.length}개` : `총 ${projects.length}개의 프로젝트`}
        </p>
      </div>

      <nav aria-label="기술 태그 필터" className="flex flex-wrap gap-1.5">
        <Link href="/projects" className={chip(!active)}>
          All
        </Link>
        {tags.map((t) => (
          <Link key={t} href={`/projects?tag=${encodeURIComponent(t)}`} className={chip(t === active)}>
            #{t}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 sm:grid-cols-2">
        {shown.map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
    </div>
  );
}
