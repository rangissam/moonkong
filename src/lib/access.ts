import { z } from "zod";

export type AppRole = "teacher" | "student";

export function roleHome(role: AppRole | null | undefined) {
  return role === "teacher" ? "/teacher/sets" as const : "/student" as const;
}

export function roleRedirect(role: AppRole | null | undefined, screen: AppRole) {
  return role === screen ? null : roleHome(role);
}

export const emailSchema = z.string().trim().min(1, "이메일을 입력해 주세요.").max(255, "이메일은 255자 이내로 입력해 주세요.").email("올바른 이메일 형식으로 입력해 주세요.");
export const nameSchema = z.string().trim().min(1, "이름을 입력해 주세요.").max(100, "이름은 100자 이내로 입력해 주세요.");
export const signupSchema = z.object({ email: emailSchema, password: z.string().min(6, "비밀번호는 6자 이상이어야 해요.").max(128, "비밀번호는 128자 이내로 입력해 주세요."), name: nameSchema });
export const signinSchema = z.object({ email: emailSchema, password: z.string().min(1, "비밀번호를 입력해 주세요.").max(128, "비밀번호는 128자 이내로 입력해 주세요.") });