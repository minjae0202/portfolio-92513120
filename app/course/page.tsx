import type { Metadata } from "next";
import Link from "next/link";
import { getCourseLogs } from "@/lib/course-log";
import { ProjectLinks } from "@/components/ProjectLinks";

export const metadata: Metadata = { title: "Course Log" };

export default async function CoursePage() {
  const logs = await getCourseLogs();

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold">Course Log</h1>
        <p className="mt-2 max-w-2xl text-muted">
          웹서버보안프로그래밍 강의 실습 프로젝트(공지사항 게시판)를 주차별로 어떻게 키워 왔는지 기록합니다.
        </p>
        <div className="mt-4">
          <ProjectLinks repoUrl="https://github.com/minjae0202/wss-2026-2" deployUrl="https://wss-2026-2.vercel.app/" size="md" />
        </div>
      </div>

      <ol className="relative flex flex-col gap-6 border-l border-line pl-6">
        {logs.map((log) => (
          <li key={log.id} className="relative">
            <span className="absolute -left-[1.85rem] top-1.5 size-3 rounded-full border-2 border-accent bg-background" />
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="font-mono text-xs font-medium text-accent">WEEK {String(log.week).padStart(2, "0")}</span>
              <h2 className="text-lg font-semibold">{log.title}</h2>
              {log.date && <span className="font-mono text-xs text-muted">{log.date}</span>}
            </div>
            {log.summary && <p className="mt-1 text-sm text-muted">{log.summary}</p>}
            {log.topics.length > 0 && (
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {log.topics.map((t) => (
                  <li key={t} className="rounded-md bg-subtle px-2 py-0.5 text-xs">
                    {t}
                  </li>
                ))}
              </ul>
            )}
            {log.link && (
              <Link href={log.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block font-mono text-xs text-accent hover:underline">
                실습 기록 보기 ↗
              </Link>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
