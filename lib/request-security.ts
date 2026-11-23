import { createHash } from "node:crypto";

// Vercel은 x-forwarded-for의 첫 값을 실제 접속 IP로 채워줌 (클라이언트가 보낸 값은 덮어씀)
export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip") || "unknown";
}

// IP 같은 식별값은 원본 그대로 DB에 남기지 않고, 비밀값을 섞은 해시로만 저장
export function hashIdentifier(value: string): string {
  return createHash("sha256")
    .update(`${process.env.AUTH_SECRET ?? ""}:${value}`)
    .digest("hex")
    .slice(0, 32);
}
