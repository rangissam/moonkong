import { describe, it, expect } from "vitest";
import { roleHome, roleRedirect, signinSchema, signupSchema } from "@/lib/access";
import { learningRecordSchema } from "@/lib/learning-records";

describe("인증과 역할 규칙", () => {
  it("학생이 교사 주소를 열면 학생 홈으로 보낸다", () => expect(roleRedirect("student", "teacher")).toBe("/student"));
  it("교사는 학생 주소 대신 교사 화면으로 보낸다", () => expect(roleRedirect("teacher", "student")).toBe("/teacher/sets"));
  it("각 역할은 자기 화면만 허용한다", () => { expect(roleRedirect("student", "student")).toBeNull(); expect(roleRedirect("teacher", "teacher")).toBeNull(); });
  it("학생 홈이 기본 시작 화면이다", () => expect(roleHome("student")).toBe("/student"));
  it("가입할 때 이름이 필수다", () => expect(signupSchema.safeParse({ email: "student@example.com", password: "valid-password", name: " " }).success).toBe(false));
  it("유효한 이름과 이메일 가입을 허용한다", () => expect(signupSchema.parse({ email: "student@example.com", password: "valid-password", name: " 학생 " }).name).toBe("학생"));
  it("잘못된 이메일을 거절한다", () => expect(signinSchema.safeParse({ email: "student", password: "password" }).success).toBe(false));
  it("정답 수가 총 문항 수를 넘을 수 없다", () => expect(learningRecordSchema.safeParse({ homeworkId: "hw-1", kind: "quiz", score: 7, total: 6 }).success).toBe(false));
});
