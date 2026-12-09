import { cn } from "@/lib/utils";
import mascot from "@/assets/moonkong-mascot.asset.json";

export const mascotUrl = mascot.url;

export function BrandMark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 font-extrabold tracking-tight", className)}>
      <img src="/favicon.png" alt="" width={36} height={36} className="size-9 rounded-xl" />
      <span className="text-xl">문<span className="text-primary">콩</span></span>
    </span>
  );
}
