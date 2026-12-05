import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { AppRole } from "./access";

export type { AppRole } from "./access";

export interface Me {
  id: string;
  email: string;
  role: AppRole | null;
  displayName: string;
}

export const meQueryOptions = () =>
  queryOptions({
    queryKey: ["me"],
    staleTime: 0,
    queryFn: async (): Promise<Me | null> => {
      const {
        data: { user },
        error,
      } = await supabase.auth.getUser();
      if (error && user) throw new Error("로그인 정보를 확인하지 못했어요.");
      if (!user) return null;
      const [roleRes, profileRes] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle(),
        supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle(),
      ]);
      if (roleRes.error) throw roleRes.error;
      if (profileRes.error) throw profileRes.error;
      const email = user.email ?? "";
      return {
        id: user.id,
        email,
        role: (roleRes.data?.role as AppRole | undefined) ?? null,
        displayName: profileRes.data?.display_name || email.split("@")[0] || "사용자",
      };
    },
  });
