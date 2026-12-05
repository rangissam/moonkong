import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { StudentShell } from "@/components/app/shells";
import { ErrorState, LoadingState } from "@/components/app/states";
import { meQueryOptions } from "@/lib/me";
import { roleRedirect } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/student")({
  beforeLoad: async ({ context }) => {
    const me = await context.queryClient.fetchQuery(meQueryOptions());
    if (!me?.role) throw new Error("계정 정보를 확인하지 못했어요.");
    const destination = roleRedirect(me?.role, "student");
    if (destination) throw redirect({ to: destination, replace: true });
  },
  pendingComponent: () => (
    <div className="mx-auto max-w-md px-4 py-10">
      <LoadingState />
    </div>
  ),
  errorComponent: ({ reset }) => (
    <div className="mx-auto max-w-md px-4 py-10">
      <ErrorState title="학생 화면을 열지 못했어요" onRetry={reset} />
    </div>
  ),
  component: StudentLayout,
});

function StudentLayout() {
  const { data: me } = useSuspenseQuery(meQueryOptions());
  if (!me) return null;
  return (
    <StudentShell me={me}>
      <Outlet />
    </StudentShell>
  );
}
