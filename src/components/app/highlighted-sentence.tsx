import { makeBlank } from "@/lib/blank";
import { cn } from "@/lib/utils";

export function HighlightedSentence({ text, form, className }: { text: string; form: string; className?: string }) {
  const parts = makeBlank(text, form);
  return (
    <p lang="en" className={cn("font-en text-lg leading-relaxed", className)}>
      {parts ? (
        <>
          {parts.before}
          <mark className="mark-word bg-transparent text-foreground">{parts.answer}</mark>
          {parts.after}
        </>
      ) : (
        text
      )}
    </p>
  );
}
