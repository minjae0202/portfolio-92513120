import Link from "next/link";
import { auth } from "@/auth";
import { isAdmin } from "@/lib/authz";
import { cycleThemeAction, logoutAction } from "@/lib/actions";
import { getTheme } from "@/lib/theme";

const nav = [
  { href: "/about", label: "About" },
  { href: "/projects", label: "Projects" },
  { href: "/course", label: "Course" },
  { href: "/guestbook", label: "Guestbook" },
  { href: "/security", label: "Security" },
];

export async function SiteHeader() {
  const [session, theme] = await Promise.all([auth(), getTheme()]); // 서버에서 쿠키를 읽어 완성된 HTML을 내려줌
  const themeIcon = { system: "◐", dark: "☾", light: "☀" }[theme];
  const themeLabel = { system: "시스템 테마", dark: "다크 테마", light: "라이트 테마" }[theme];

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-background/80 backdrop-blur">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-2 gap-y-1 px-4 py-2 sm:h-14 sm:flex-nowrap sm:gap-8 sm:py-0">
        <Link href="/" className="shrink-0 whitespace-nowrap font-mono text-sm font-semibold">
          <span className="text-accent">~/</span>Portfolio
          <span className="ml-0.5 hidden h-3.5 w-1.5 translate-y-0.5 animate-pulse bg-accent sm:inline-block" />
        </Link>
        <nav className="order-last flex w-full min-w-0 overflow-x-auto font-mono [scrollbar-width:none] text-xs sm:order-none sm:w-auto sm:flex-1 sm:gap-1 sm:text-sm">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="whitespace-nowrap rounded-md px-1.5 py-1 text-muted hover:bg-subtle hover:text-foreground sm:px-2"
            >
              {item.label}
            </Link>
          ))}
          {isAdmin(session) && (
            <Link href="/admin" className="whitespace-nowrap rounded-md px-1.5 py-1 text-accent hover:bg-subtle sm:px-2">
              Admin
            </Link>
          )}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2 text-sm sm:ml-0">
          <form action={cycleThemeAction}>
            <input type="hidden" name="current" value={theme} />
            <button
              title={`${themeLabel} (눌러서 변경)`}
              aria-label={`${themeLabel}, 눌러서 변경`}
              className="flex size-8 items-center justify-center rounded-md border border-line text-muted hover:border-accent hover:text-accent"
            >
              {themeIcon}
            </button>
          </form>
          {session?.user ? (
            <>
              <Link href="/account" className="whitespace-nowrap text-muted hover:text-accent">
                <span className="sm:hidden">계정</span>
                <span className="hidden sm:inline">{session.user.name}님</span>
              </Link>
              <form action={logoutAction}>
                <button className="whitespace-nowrap rounded-md border border-line px-2.5 py-1.5 hover:border-accent hover:text-accent sm:px-3">
                  로그아웃
                </button>
              </form>
            </>
          ) : (
            <Link
              href="/login"
              className="whitespace-nowrap rounded-md border border-line px-2.5 py-1.5 hover:border-accent hover:text-accent sm:px-3"
            >
              로그인
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
