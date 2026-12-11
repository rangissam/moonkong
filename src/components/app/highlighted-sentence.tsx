import { makeBlank } from "@/lib/blank";
import { cn } from "@/lib/utils";

export function HighlightedSentence({ text, form, className, unlearned = false }: { text: string; form: string; className?: string; unlearned?: boolean }) {
  const parts = makeBlank(text, form);
  return (
    <p lang="en" className={cn("font-en text-lg leading-relaxed", className)}>
      {parts ? (
        <>
          {parts.before}
          {unlearned ? <span className="text-muted-foreground/60">{parts.answer}</span> : <mark className="mark-word bg-transparent text-foreground">{parts.answer}</mark>}
          {parts.after}
        </>
      ) : (
        text
      )}
    </p>
  );
}
