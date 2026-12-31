import { Badge } from "@/components/ui/badge";

/** Says where a number comes from. Shown everywhere a food's calories appear. */
const LABELS = { reference: "USDA reference", recipe: "Recipe estimate", own: "Your food", REFERENCE: "Reference", USER_ENTERED: "Your food", AI_ESTIMATE: "AI estimate" } as const;
export const Quality = ({ of }: { of: keyof typeof LABELS }) => <Badge tone={of === "AI_ESTIMATE" || of === "recipe" ? "accent" : "neutral"}>{LABELS[of]}</Badge>;
