import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/authz";
import { getCourseLog } from "@/lib/course-log";
import { updateCourseLogAction } from "@/lib/actions";
import { CourseLogForm } from "@/components/CourseLogForm";

export const metadata: Metadata = { title: "주차 기록 수정" };

export default async function EditCourseLogPage({ params }: PageProps<"/admin/course/[id]/edit">) {
  await requireAdmin();
  const { id } = await params;
  const log = await getCourseLog(id);
  if (!log) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/course" className="text-sm text-muted hover:text-foreground">← 강의 실습 기록</Link>
        <h1 className="mt-2 text-3xl font-bold">{log.week}주차 기록 수정</h1>
      </div>
      <CourseLogForm action={updateCourseLogAction} log={log} submitLabel="저장" />
    </div>
  );
}
