import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { BarChart3, BookOpenCheck, Layers, LogOut, Library, MessageSquareQuote, School, TrendingUp, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandMark } from "./brand";
import { PreviewSwitcher } from "./preview-switcher";
import { ClassCodeBanner } from "./class-code-banner";
import { useSignOut } from "@/hooks/use-sign-out";
import type { Me } from "@/lib/me";

const teacherNav = [
  { to: "/teacher/sets", label: "단어 세트", icon: Layers },
  { to: "/teacher/sentences", label: "문장 은행", icon: Library },
  { to: "/teacher/classes", label: "우리 반", icon: School },
  { to: "/teacher/results", label: "숙제 결과", icon: BarChart3 },
  { to: "/teacher/grammar", label: "문법 범위", icon: BookOpenCheck },
  { to: "/teacher/improvement", label: "개선 지표", icon: TrendingUp },
  { to: "/teacher/evidence", label: "왜 만들었나요?", icon: MessageSquareQuote },
] as const;

export function TeacherShell({ me, children }: { me: Me; children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-6">
          <Link to="/teacher/sets" aria-label="교사 홈">
            <BrandMark />
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label="교사 메뉴">
            {teacherNav.map(({ to, label, icon: Icon }) => (
              <Link
                key={to}
                to={to}
                className="flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                activeProps={{ className: "bg-primary-soft text-accent-foreground hover:bg-primary-soft" }}
              >
                <Icon className="size-4" />
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right text-sm leading-tight sm:block">
              <div className="font-semibold">{me.displayName} 선생님</div>
              <div className="text-xs text-muted-foreground">{me.email}</div>
            </div>
            <Button asChild variant="ghost" size="sm"><Link to="/account"><UserRound /> 내 정보</Link></Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut /> 로그아웃
            </Button>
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden" aria-label="교사 메뉴">
          {teacherNav.map(({ to, label, icon: Icon }) => (
            <Link
              key={to}
              to={to}
              className="flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground"
              activeProps={{ className: "bg-primary-soft text-accent-foreground" }}
            >
              <Icon className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
      </header>
      <ClassCodeBanner />
      <main className="mx-auto max-w-7xl px-6 py-10">{children}</main>
      <footer className="mx-auto max-w-7xl px-6 pb-10">
        <PreviewSwitcher />
      </footer>
    </div>
  );
}

export function StudentShell({ me, children }: { me: Me; children: ReactNode }) {
  const signOut = useSignOut();
  return (
    <div className="min-h-screen pb-10">
      <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-4 px-4 md:h-16 md:px-6">
          <Link to="/student" aria-label="학생 홈">
            <BrandMark className="text-sm md:text-base" />
          </Link>
          <div className="ml-auto flex items-center gap-2">
            <span className="hidden text-sm font-semibold sm:inline">{me.displayName}</span>
            <Button asChild variant="ghost" size="sm"><Link to="/account" aria-label="내 정보"><UserRound /> <span className="hidden sm:inline">내 정보</span></Link></Button>
            <Button variant="ghost" size="sm" onClick={signOut} aria-label="로그아웃">
              <LogOut /> <span className="hidden sm:inline">로그아웃</span>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-6 md:px-6 md:py-10">{children}</main>
      <div className="mx-auto max-w-4xl px-4 md:px-6">
        <PreviewSwitcher />
      </div>
    </div>
  );
}
