"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { AuthError, CredentialsSignin } from "next-auth";
import { auth, signIn, signOut } from "@/auth";
import { createUser } from "@/lib/users";
import { createEntry, deleteEntry } from "@/lib/guestbook";
import { createProject, deleteProject, updateProject } from "@/lib/projects";
import { updateProfile } from "@/lib/profile";
import { isAdmin, requireAdmin } from "@/lib/authz";
import { rateLimit } from "@/lib/rate-limit";
import { clientIp } from "@/lib/request-security";
import {
  formObject,
  guestbookSchema,
  objectId,
  profileSchema,
  projectSchema,
  registerSchema,
} from "@/lib/validation";

/* ───────── 인증 (7주차) ───────── */

export async function registerAction(formData: FormData) {
  if (!(await rateLimit("register", clientIp(await headers())))) redirect("/register?error=rate");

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

/* ───────── 방명록 ───────── */

export async function createEntryAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const parsed = guestbookSchema.safeParse(formObject(formData));
  if (!parsed.success) redirect("/guestbook");
  if (!(await rateLimit("guestbook", session.user.id))) redirect("/guestbook?error=rate");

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

function revalidateProjects() {
  revalidatePath("/");
  revalidatePath("/projects");
  revalidatePath("/admin");
}

export async function createProjectAction(formData: FormData) {
  await requireAdmin();
  const project = await createProject(parseProject(formData));
  revalidateProjects();
  redirect(`/projects/${project.id}`);
}

export async function updateProjectAction(formData: FormData) {
  await requireAdmin();
  const id = parseId(formData);
  await updateProject(id, parseProject(formData));
  revalidateProjects();
  revalidatePath(`/projects/${id}`);
  redirect("/admin");
}

export async function deleteProjectAction(formData: FormData) {
  await requireAdmin();
  await deleteProject(parseId(formData));
  revalidateProjects();
}

export async function updateProfileAction(formData: FormData) {
  await requireAdmin();

  const parsed = profileSchema.safeParse(formObject(formData));
  if (!parsed.success) throw new Error("입력값을 확인해주세요. (이름 필수, 이메일·GitHub 주소 형식)");

  await updateProfile(parsed.data);
  revalidatePath("/", "layout");
  redirect("/admin");
}
