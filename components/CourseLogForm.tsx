import type { CourseLog } from "@/lib/course-log";
import { SubmitButton } from "@/components/SubmitButton";

type Props = {
  action: (formData: FormData) => Promise<void>;
  log?: CourseLog;
  submitLabel: string;
};

export function CourseLogForm({ action, log, submitLabel }: Props) {
  return (
    <form action={action} className="flex flex-col gap-5">
      {log && <input type="hidden" name="id" value={log.id} />}
      <div className="grid gap-5 sm:grid-cols-[8rem_1fr_10rem]">
        <div>
          <label htmlFor="week" className="label">주차 *</label>
          <input id="week" name="week" type="number" min={0} max={30} required defaultValue={log?.week} className="field" />
        </div>
        <div>
          <label htmlFor="title" className="label">제목 *</label>
          <input id="title" name="title" required maxLength={100} defaultValue={log?.title} className="field" />
        </div>
        <div>
          <label htmlFor="date" className="label">날짜</label>
          <input id="date" name="date" maxLength={30} placeholder="2026.10.01" defaultValue={log?.date} className="field" />
        </div>
      </div>
      <div>
        <label htmlFor="summary" className="label">요약</label>
        <textarea id="summary" name="summary" rows={3} maxLength={1000} defaultValue={log?.summary} className="field" />
      </div>
      <div>
        <label htmlFor="topics" className="label">배운 내용 (한 줄에 하나)</label>
        <textarea id="topics" name="topics" rows={5} defaultValue={log?.topics.join("\n")} className="field" />
      </div>
      <div>
        <label htmlFor="link" className="label">실습 커밋 / PR 주소</label>
        <input id="link" name="link" type="url" placeholder="https://github.com/..." defaultValue={log?.link} className="field" />
      </div>
      <div>
        <SubmitButton label={submitLabel} />
      </div>
    </form>
  );
}
