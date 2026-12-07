"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";
import { auth, forgetSessionCheck, signIn, signOut } from "@/auth";
import { changePassword, createUser } from "@/lib/users";
import { createEntry, deleteEntry } from "@/lib/guestbook";
import { createProject, deleteProject, updateProject } from "@/lib/projects";
import { updateProfile } from "@/lib/profile";
import { isAdmin, requireAdmin } from "@/lib/authz";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-security";
import { logSecurityEvent, maskEmail } from "@/lib/security-log";
import {
  formObject,
  guestbookSchema,
  objectId,
  passwordChangeSchema,
  profileSchema,
  projectSchema,
  registerSchema,
} from "@/lib/validation";

/* ───────── 인증 (7주차) ───────── */

async function ip() {
  return clientIp(await headers());
}

export async function registerAction(formData: FormData) {
  if (!(await rateLimit("register", await ip()))) {
    await logSecurityEvent({ type: "rate_limited", ip: await ip(), detail: "register" });
    redirect("/register?error=rate");
  }

  const parsed = registerSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    const badPassword = parsed.error.issues.some((i) => i.path[0] === "password");
    redirect(`/register?error=${badPassword ? "password" : "invalid"}`);
  }
  const { name, email, password } = parsed.data;

  try {
    await createUser({ name, email, password });
  } catch {
    redirect("/register?error=exists");
  }
  await logSecurityEvent({ type: "register", ip: await ip(), user: maskEmail(email) });
  await signIn("credentials", { email, password, redirectTo: "/" });
}

export async function loginAction(formData: FormData) {
  try {
    await signIn("credentials", formData);
  } catch (error) {
    if (error instanceof CredentialsSignin && error.code === "rate_limited") {
      redirect("/login?error=rate");
    }
    if (error instanceof AuthError) {
      redirect("/login?error=1"); // 실패 이유는 구분하지 않음
    }
    throw error; // 리다이렉트 신호는 반드시 다시 던짐
  }
}

export async function logoutAction() {
  await signOut({ redirectTo: "/" });
}

// OWASP A07 — 비밀번호 변경: 현재 비밀번호 재확인 + 변경 후 모든 기존 세션 무효화
export async function changePasswordAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;
  const who = maskEmail(session.user.email);

  if (!(await rateLimit("password", userId))) {
    await logSecurityEvent({ type: "rate_limited", ip: await ip(), user: who, detail: "password change" });
    redirect("/account?error=rate");
  }

  const parsed = passwordChangeSchema.safeParse(formObject(formData));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const code = issue?.message === "mismatch" ? "mismatch" : issue?.message === "same" ? "same" : "password";
    redirect(`/account?error=${code}`);
  }

  const result = await changePassword(userId, parsed.data.current, parsed.data.next);
  if (result !== "ok") {
    await logSecurityEvent({ type: "password_change_failed", ip: await ip(), user: who, detail: "wrong current password" });
    redirect("/account?error=current");
  }

  await logSecurityEvent({ type: "password_changed", ip: await ip(), user: who });
  forgetSessionCheck(userId);
  await signOut({ redirectTo: "/login?changed=1" }); // 현재 세션도 끊고 새 비밀번호로 다시 로그인
}

/* ───────── 방명록 ───────── */

export async function createEntryAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = guestbookSchema.safeParse(formObject(formData));
  if (!parsed.success) redirect("/guestbook");
  if (!(await rateLimit("guestbook", session.user.id))) {
    await logSecurityEvent({ type: "rate_limited", ip: await ip(), user: maskEmail(session.user.email), detail: "guestbook" });
    redirect("/guestbook?error=rate");
  }

  await createEntry({
    userId: session.user.id,
    authorName: session.user.name ?? "익명",
    message: parsed.data.message,
  });
  revalidatePath("/guestbook");
}

export async function deleteEntryAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) return;
  await deleteEntry(id.data, session.user.id, isAdmin(session));
  revalidatePath("/guestbook");
}

/* ───────── 관리자: 프로젝트 / 프로필 ───────── */

function parseProject(formData: FormData) {
  const parsed = projectSchema.safeParse(formObject(formData));
  if (!parsed.success) throw new Error("입력값을 확인해주세요. (제목·소개 필수, 주소는 http(s)만 가능)");
  return parsed.data;
}

function parseId(formData: FormData): string {
  const id = objectId.safeParse(formData.get("id"));
  if (!id.success) throw new Error("잘못된 요청입니다.");
  return id.data;
}

async function logAdmin(session: { user?: { email?: string | null } }, detail: string) {
  await logSecurityEvent({ type: "admin_action", ip: await ip(), user: maskEmail(session.user?.email), detail });
}

function revalidateProjects() {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin");
}

export async function createProjectAction(formData: FormData) {
  const session = await requireAdmin();
  const project = await createProject(parseProject(formData));
  await logAdmin(session, `project created: ${project.title}`);
  revalidateProjects();
  redirect(`/projects/${project.id}`);
}

export async function updateProjectAction(formData: FormData) {
  const session = await requireAdmin();
  const id = parseId(formData);
  await updateProject(id, parseProject(formData));
  await logAdmin(session, `project updated: ${id}`);
  revalidateProjects();
  revalidatePath(`/projects/${id}`);
  redirect("/admin");
}

export async function deleteProjectAction(formData: FormData) {
  const session = await requireAdmin();
  const id = parseId(formData);
  await deleteProject(id);
  await logAdmin(session, `project deleted: ${id}`);
  revalidateProjects();
}

export async function updateProfileAction(formData: FormData) {
  const session = await requireAdmin();

  const parsed = profileSchema.safeParse(formObject(formData));
  if (!parsed.success) throw new Error("입력값을 확인해주세요. (이름 필수, 이메일·GitHub 주소 형식)");

  await updateProfile(parsed.data);
  await logAdmin(session, "profile updated");
  revalidatePath("/", "layout");
  redirect("/admin");
}
