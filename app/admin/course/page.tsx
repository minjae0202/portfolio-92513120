import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/authz";
import { getCourseLogs } from "@/lib/course-log";
import { deleteCourseLogAction } from "@/lib/actions";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = { title: "강의 실습 기록 관리" };

export default async function AdminCoursePage() {
  await requireAdmin();
  const logs = await getCourseLogs();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <Link href="/admin" className="text-sm text-muted hover:text-foreground">← 관리자</Link>
          <h1 className="mt-2 text-3xl font-bold">강의 실습 기록</h1>
        </div>
        <Link href="/admin/course/new" className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-strong">
          + 새 주차
        </Link>
      </div>

      <div className="overflow-x-auto rounded-lg border border-line bg-card">
        <table className="w-full text-sm">
          <thead className="border-b border-line text-left text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">주차</th>
              <th className="px-4 py-3 font-medium">제목</th>
              <th className="px-4 py-3 font-medium">날짜</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id} className="border-b border-line last:border-0">
                <td className="px-4 py-3 font-mono text-muted">{log.week}</td>
                <td className="px-4 py-3 font-medium">{log.title}</td>
                <td className="px-4 py-3 font-mono text-xs text-muted">{log.date || "—"}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <Link href={`/admin/course/${log.id}/edit`} className="rounded-lg px-3 py-2 text-sm hover:bg-subtle">
                      수정
                    </Link>
                    <form action={deleteCourseLogAction}>
                      <input type="hidden" name="id" value={log.id} />
                      <SubmitButton label="삭제" pendingLabel="삭제 중..." variant="danger" />
                    </form>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
