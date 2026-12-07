import type { Metadata } from "next";
import Link from "next/link";
import { requireAdmin } from "@/lib/authz";
import { createCourseLogAction } from "@/lib/actions";
import { CourseLogForm } from "@/components/CourseLogForm";

export const metadata: Metadata = { title: "새 주차 기록" };

export default async function NewCourseLogPage() {
  await requireAdmin();
  return (
    <div className="flex flex-col gap-6">
      <div>
        <Link href="/admin/course" className="text-sm text-muted hover:text-foreground">← 강의 실습 기록</Link>
        <h1 className="mt-2 text-3xl font-bold">새 주차 기록</h1>
      </div>
      <CourseLogForm action={createCourseLogAction} submitLabel="추가" />
    </div>
  );
}
