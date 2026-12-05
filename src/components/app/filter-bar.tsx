import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { GRADES, UNITS, gradeLabel, unitLabel } from "@/lib/labels";

export interface FilterValue {
  q: string;
  grade: string; // "all" | "1" | "2" | "3"
  unit: string; // "all" | "1".."8"
}

export const EMPTY_FILTER: FilterValue = { q: "", grade: "all", unit: "all" };

export function matchesFilter(f: FilterValue, item: { grade: number; unit: number }, haystack: string[]): boolean {
  if (f.grade !== "all" && String(item.grade) !== f.grade) return false;
  if (f.unit !== "all" && String(item.unit) !== f.unit) return false;
  const q = f.q.trim().toLowerCase();
  if (!q) return true;
  return haystack.some((h) => h.toLowerCase().includes(q));
}

export function FilterBar({
  value,
  onChange,
  placeholder = "검색",
  children,
}: {
  value: FilterValue;
  onChange: (next: FilterValue) => void;
  placeholder?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-3xl border bg-card p-3 shadow-[var(--shadow-soft)] md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={value.q}
          onChange={(e) => onChange({ ...value, q: e.target.value })}
          placeholder={placeholder}
          aria-label="검색"
          className="h-11 rounded-2xl border-0 bg-muted pl-11 shadow-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-2 md:flex">
        <Select value={value.grade} onValueChange={(grade) => onChange({ ...value, grade })}>
          <SelectTrigger className="h-11 rounded-2xl md:w-32" aria-label="학년">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 학년</SelectItem>
            {GRADES.map((g) => (
              <SelectItem key={g} value={String(g)}>
                {gradeLabel(g)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={value.unit} onValueChange={(unit) => onChange({ ...value, unit })}>
          <SelectTrigger className="h-11 rounded-2xl md:w-32" aria-label="단원">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">전체 단원</SelectItem>
            {UNITS.map((u) => (
              <SelectItem key={u} value={String(u)}>
                {unitLabel(u)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {children}
      </div>
    </div>
  );
}
