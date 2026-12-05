import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-[var(--shadow-pop)]">
        <span className="font-en text-lg leading-none">Aa</span>
      </span>
      <span>
        문장<span className="text-primary">단어</span>
      </span>
    </span>
  );
}
