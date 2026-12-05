import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { TeacherShell } from "@/components/app/shells";
import { ErrorState, LoadingState } from "@/components/app/states";
import { meQueryOptions } from "@/lib/me";
import { roleRedirect } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/teacher")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery(meQueryOptions());
    if (!me?.role) throw new Error("계정 정보를 확인하지 못했어요.");
    const destination = roleRedirect(me?.role, "teacher");
    if (destination) throw redirect({ to: destination, replace: true });
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-5xl px-6 py-16">
      <LoadingState />
    </div>
  ),
  errorComponent: ({ reset }) => (
    <div className="mx-auto max-w-2xl px-6 py-16">
      <ErrorState title="교사 화면을 열지 못했어요" onRetry={reset} />
    </div>
  ),
  component: TeacherLayout,
});

function TeacherLayout() {
  const { data: me } = useSuspenseQuery(meQueryOptions());
  if (!me) return null;
  return (
    <TeacherShell me={me}>
      <Outlet />
    </TeacherShell>
  );
}
