import { z } from 'zod';

export const improvementSchema = z.object({
  wordCount: z.number(), approvedCount: z.number(), unlinkedCount: z.number(),
  exactCount: z.number(), semanticCount: z.number(), aiCount: z.number(),
  submissionCount: z.number(), attempts: z.number(), firstCorrect: z.number(), firstCorrectNoHint: z.number(),
  retryAttempts: z.number(), retryCorrect: z.number(), untrackedRetries: z.number(),
  firstSearchAt: z.string().nullable(), lastLinkAt: z.string().nullable(),
});
export type ImprovementCounts = z.infer<typeof improvementSchema>;
export function ratio(numerator: number, denominator: number): number | null {
  return denominator > 0 ? Math.round(numerator / denominator * 1000) / 10 : null;
}
export function improvementValues(data: ImprovementCounts) {
  const start = data.firstSearchAt ? Date.parse(data.firstSearchAt) : NaN;
  const end = data.lastLinkAt ? Date.parse(data.lastLinkAt) : NaN;
  return {
    average: data.wordCount ? Math.round(data.approvedCount / data.wordCount * 10) / 10 : null,
    firstTryRate: ratio(data.firstCorrect, data.attempts),
    noHintFirstTryRate: ratio(data.firstCorrectNoHint, data.attempts),
    retryRate: ratio(data.retryCorrect, data.retryAttempts),
    minutes: Number.isFinite(start) && Number.isFinite(end) && end >= start ? Math.round((end - start) / 6000) / 10 : null,
  };
}

export const aiQualitySchema = z.object({ generated: z.number(), discarded: z.number(), filtered: z.number(), approvedAi: z.number(), editedApprovedAi: z.number() });
export type AIQualityCounts = z.infer<typeof aiQualitySchema>;
/** Share of approved AI examples a teacher edited before approving; null with no approved AI examples. */
export function editedRate(c: Pick<AIQualityCounts, 'approvedAi' | 'editedApprovedAi'>): number | null {
  return c.approvedAi ? Math.round((c.editedApprovedAi / c.approvedAi) * 100) : null;
}
