import { z } from "zod";
import { Certainty, Confidence, Department } from "@/generated/prisma/enums";

export const comparisonSchema = z.object({
  changes: z.array(z.object({
    field: z.string().trim().min(1).max(120),
    oldValue: z.string().trim().min(1).max(500).nullable(),
    newValue: z.string().trim().min(1).max(500).nullable(),
    oldEvidence: z.string().min(1).max(800),
    newEvidence: z.string().min(1).max(800),
    affectedDepartments: z.array(z.enum(Department)).max(8),
    suggestedAction: z.string().trim().min(1).max(500),
    certainty: z.enum(Certainty),
    confidence: z.enum(Confidence),
  }).strict()).max(40),
}).strict();

export class ComparisonError extends Error {}

function normalise(value: string | null) {
  return value?.trim().replace(/\s+/g, " ").toLowerCase() ?? "";
}

export function parseComparison(raw: string, oldText: string, newText: string) {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    throw new ComparisonError("The AI returned unreadable JSON. Try the comparison again.");
  }
  const result = comparisonSchema.safeParse(data);
  if (!result.success) {
    throw new ComparisonError("The AI response did not match the expected format. Try again.");
  }

  return result.data.changes.flatMap(item => {
    const oldValue = normalise(item.oldValue);
    const newValue = normalise(item.newValue);
    if (oldValue === newValue) return [];
    if (
      !item.oldEvidence.trim() || !item.newEvidence.trim() ||
      !oldText.includes(item.oldEvidence) || !newText.includes(item.newEvidence) ||
      !normalise(item.oldEvidence).includes(oldValue) ||
      !normalise(item.newEvidence).includes(newValue)
    ) {
      throw new ComparisonError("AI evidence did not match the briefs. No changes were saved. Try again.");
    }
    return [{ ...item, affectedDepartments: [...new Set(item.affectedDepartments)] }];
  });
}
