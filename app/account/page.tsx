import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { changePasswordAction, deleteAccountAction } from "@/lib/actions";
import { isAdmin } from "@/lib/authz";
import { SubmitButton } from "@/components/SubmitButton";

export const metadata: Metadata = { title: "계정" };

const ERRORS: Record<string, string> = {
  current: "현재 비밀번호가 올바르지 않습니다.",
  mismatch: "새 비밀번호와 확인 입력이 다릅니다.",
  same: "새 비밀번호는 현재 비밀번호와 달라야 합니다.",
  password: "새 비밀번호는 8~72자로 입력해주세요.",
  rate: "시도가 너무 많습니다. 10분 후 다시 시도해주세요.",
  confirm: "탈퇴하려면 확인 칸에 '탈퇴'를 정확히 입력해주세요.",
  admin: "관리자 계정은 탈퇴할 수 없습니다.",
};

export default async function AccountPage({ searchParams }: PageProps<"/account">) {
  const session = await auth();
  if (!session?.user) redirect("/login");
  const { error } = await searchParams;
  const message = typeof error === "string" ? ERRORS[error] : undefined;

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">계정</h1>
        <p className="mt-1 text-sm text-muted">
          {session.user.name} · {session.user.email}
        </p>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-lg font-semibold">비밀번호 변경</h2>
        {message && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
            {message}
          </p>
        )}
        <form action={changePasswordAction} className="flex flex-col gap-4">
          <div>
            <label htmlFor="current" className="label">현재 비밀번호</label>
            <input id="current" name="current" type="password" required maxLength={72} autoComplete="current-password" className="field" />
          </div>
          <div>
            <label htmlFor="next" className="label">새 비밀번호 (8~72자)</label>
            <input id="next" name="next" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" />
          </div>
          <div>
            <label htmlFor="confirm" className="label">새 비밀번호 확인</label>
            <input id="confirm" name="confirm" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className="field" />
          </div>
          <SubmitButton label="비밀번호 변경" pendingLabel="변경 중..." />
        </form>
        <p className="text-xs text-muted">
          변경하면 이 기기를 포함해 로그인된 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인해야 합니다.
        </p>
      </section>

      <section className="flex flex-col gap-4 border-t border-line pt-6">
        <h2 className="text-lg font-semibold text-red-600 dark:text-red-400">회원 탈퇴</h2>
        {isAdmin(session) ? (
          <p className="text-sm text-muted">관리자 계정은 탈퇴할 수 없습니다.</p>
        ) : (
          <form action={deleteAccountAction} className="flex flex-col gap-4">
            <p className="text-sm text-muted">계정과 작성한 방명록 글이 모두 삭제되며 되돌릴 수 없습니다.</p>
            <div>
              <label htmlFor="delete-password" className="label">비밀번호</label>
              <input id="delete-password" name="password" type="password" required maxLength={72} autoComplete="current-password" className="field" />
            </div>
            <div>
              <label htmlFor="confirmText" className="label">확인을 위해 &apos;탈퇴&apos;를 입력하세요</label>
              <input id="confirmText" name="confirmText" required pattern="탈퇴" autoComplete="off" className="field" />
            </div>
            <SubmitButton label="회원 탈퇴" pendingLabel="처리 중..." variant="danger" />
          </form>
        )}
      </section>
    </div>
  );
}
