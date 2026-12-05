import { createFileRoute, Navigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ErrorState, LoadingState } from "@/components/app/states";
import { meQueryOptions } from "@/lib/me";
import { roleHome } from "@/lib/access";

export const Route = createFileRoute("/_authenticated/start")({
  head: () => ({ meta: [
    { title: "내 학습 화면 — 문장단어" },
    { name: "description", content: "계정에 지정된 교사 또는 학생 화면으로 이동해요." },
    { property: "og:title", content: "내 학습 화면 — 문장단어" },
    { property: "og:description", content: "계정에 지정된 학습 화면을 열어요." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: StartPage,
});

function StartPage() {
  const me = useQuery(meQueryOptions());
  if (me.isPending) return <div className="mx-auto max-w-md px-4 py-16"><LoadingState label="내 화면으로 이동하는 중이에요" rows={1} /></div>;
  if (me.isError || !me.data?.role) return <div className="mx-auto max-w-md px-4 py-16"><ErrorState title="내 정보를 불러오지 못했어요" onRetry={() => void me.refetch()} /></div>;
  return <Navigate to={roleHome(me.data.role)} replace />;
}
