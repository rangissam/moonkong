import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/teacher/")({
  beforeLoad: () => {
    throw redirect({ to: "/teacher/sets", replace: true });
  },
});
