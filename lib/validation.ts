import { z } from "zod";
import { PROJECT_CATEGORIES } from "@/lib/projects";

// 브라우저의 required·maxLength는 우회할 수 있으므로 서버에서 다시 검증

// textarea는 줄바꿈을 CRLF로 보내므로 LF로 통일
const text = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n?/g, "\n").trim())
    .pipe(z.string().max(max));

const requiredText = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\r\n?/g, "\n").trim())
    .pipe(z.string().min(1).max(max));

// javascript: 같은 스킴으로 링크 XSS가 생기지 않도록 http(s) URL만 허용 (빈 값은 허용)
const safeUrl = text(300).refine(
  (v) => v === "" || /^https?:\/\//i.test(v) && URL.canParse(v),
  "http(s) 주소만 입력할 수 있습니다."
);

const lines = (maxItems: number, maxLen: number) =>
  text(maxItems * (maxLen + 1)).transform((v) =>
    v.split("\n").map((s) => s.trim()).filter(Boolean).slice(0, maxItems).map((s) => s.slice(0, maxLen))
  );

export const objectId = z.string().regex(/^[a-f0-9]{24}$/i);

// bcrypt는 72바이트까지만 쓰므로 그 이상은 받지 않음
const password = z.string().min(8).max(72);
const email = z.string().trim().toLowerCase().pipe(z.email().max(100));

export const loginSchema = z.object({ email, password: z.string().min(1).max(72) });

export const registerSchema = z.object({ name: requiredText(50), email, password });

// 새 비밀번호는 확인 입력과 같아야 하고, 현재 비밀번호와 달라야 함
export const passwordChangeSchema = z
  .object({ current: z.string().min(1).max(72), next: password, confirm: z.string().max(72) })
  .refine((v) => v.next === v.confirm, { path: ["confirm"], message: "mismatch" })
  .refine((v) => v.next !== v.current, { path: ["next"], message: "same" });

// 탈퇴 확인: 비밀번호 + "탈퇴" 문구 직접 입력
export const deleteAccountSchema = z.object({ password: z.string().min(1).max(72), confirmText: z.literal("탈퇴") });

export const guestbookSchema = z.object({ message: requiredText(500) });

export const projectSchema = z.object({
  title: requiredText(100),
  summary: requiredText(200),
  description: text(5000),
  period: text(50),
  techStack: text(500).transform((v) =>
    v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 20).map((s) => s.slice(0, 40))
  ),
  highlights: lines(30, 300),
  // 사이트 안의 스크린샷 경로만 허용 (외부 이미지·경로 조작 차단)
  images: lines(6, 100).pipe(z.array(z.string().regex(/^\/screenshots\/[a-z0-9_-]+\.(png|jpe?g|webp)$/i))).catch([]),
  repoUrl: safeUrl,
  deployUrl: safeUrl,
  category: z.enum(Object.keys(PROJECT_CATEGORIES) as [keyof typeof PROJECT_CATEGORIES]).catch("personal"),
  featured: z.literal("on").optional().transform((v) => v === "on"),
  order: z.coerce.number().int().min(-1000).max(1000).catch(0),
});

export const courseLogSchema = z.object({
  week: z.coerce.number().int().min(0).max(30),
  title: requiredText(100),
  date: text(30),
  summary: text(1000),
  topics: lines(15, 100),
  link: safeUrl,
});

export const profileSchema = z.object({
  name: requiredText(50),
  role: text(100),
  intro: text(200),
  bio: text(5000),
  email: z.union([z.literal(""), z.email().max(100)]),
  github: safeUrl,
  // "카테고리: 항목1, 항목2" 한 줄에 하나
  skills: lines(20, 300).transform((rows) =>
    rows.map((line) => {
      const idx = line.indexOf(":");
      return {
        category: (idx === -1 ? line : line.slice(0, idx)).trim(),
        items: (idx === -1 ? "" : line.slice(idx + 1)).split(",").map((s) => s.trim()).filter(Boolean),
      };
    })
  ),
  // "기간 | 제목 | 설명" 한 줄에 하나
  timeline: lines(30, 300).transform((rows) =>
    rows.map((line) => {
      const [period = "", title = "", detail = ""] = line.split("|").map((s) => s.trim());
      return { period, title, detail };
    })
  ),
});

// FormData → 일반 객체 (체크박스처럼 값이 없으면 키가 빠짐)
export function formObject(formData: FormData): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, value] of formData) if (typeof value === "string") out[key] = value;
  return out;
}
