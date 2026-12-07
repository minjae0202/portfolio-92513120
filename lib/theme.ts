import { cookies } from "next/headers";

export const THEMES = ["system", "dark", "light"] as const;
export type Theme = (typeof THEMES)[number];

// 쿠키 값은 사용자가 바꿀 수 있으므로 허용된 값만 사용
export async function getTheme(): Promise<Theme> {
  const value = (await cookies()).get("theme")?.value;
  return THEMES.includes(value as Theme) ? (value as Theme) : "system";
}
