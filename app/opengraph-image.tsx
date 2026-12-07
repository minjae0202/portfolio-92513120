import { ImageResponse } from "next/og";

// 링크 공유 미리보기 이미지 (기본 글꼴에 한글이 없어서 영문으로 구성)
export const alt = "Kim Minjae — Security-focused Portfolio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0a0f1a",
          color: "#e6edf3",
          backgroundImage:
            "linear-gradient(rgba(148,163,184,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,0.08) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
        }}
      >
        <div style={{ display: "flex", fontSize: 32, color: "#2dd4bf" }}>~/Portfolio</div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 96, fontWeight: 700 }}>Kim Minjae</div>
          <div style={{ fontSize: 40, color: "#8b9bb0", marginTop: 12 }}>Information Security · WhiteHat School 4th</div>
        </div>
        <div style={{ display: "flex", gap: 16, fontSize: 28, color: "#2dd4bf" }}>
          <span>Next.js</span>
          <span>·</span>
          <span>MongoDB</span>
          <span>·</span>
          <span>OWASP Top 10</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
