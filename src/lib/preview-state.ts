import { useSyncExternalStore } from "react";

/** 화면 상태 미리보기: 예시 데이터 단계에서 로딩·빈 화면·오류 화면을 확인하기 위한 스위치 */
export type PreviewState = "normal" | "loading" | "empty" | "error";

let current: PreviewState = "normal";
const listeners = new Set<() => void>();

export function getPreviewState(): PreviewState {
  return current;
}

export function setPreviewState(next: PreviewState) {
  current = next;
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function usePreviewState(): PreviewState {
  return useSyncExternalStore(subscribe, getPreviewState, () => "normal" as PreviewState);
}

/** 예시 데이터를 실제 요청처럼 돌려준다(짧은 지연 + 미리보기 상태 반영). */
export async function mockFetch<T>(build: () => T | Promise<T>, empty: T): Promise<T> {
  await new Promise((r) => setTimeout(r, 450));
  const state = getPreviewState();
  if (state === "loading") await new Promise(() => {});
  if (state === "error") throw new Error("예시 오류: 데이터를 불러오지 못했어요.");
  if (state === "empty") return empty;
  return build();
}
