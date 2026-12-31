import { formatNumber } from "@/lib/format";

const grams = (n: number | null) => (n === null ? "not known" : `${formatNumber(Math.round(n * 10) / 10)} g`);
export const kcal = (n: number) => `${formatNumber(Math.round(n))} kcal`;
export const macroText = (v: { proteinG: number | null; carbsG: number | null; fatG: number | null }) => `Protein ${grams(v.proteinG)}, carbs ${grams(v.carbsG)}, fat ${grams(v.fatG)}`;
export const MacroList = ({ v }: { v: { proteinG: number | null; carbsG: number | null; fatG: number | null } }) => (
  <dl className="grid grid-cols-3 gap-3">
    {([["Protein", v.proteinG], ["Carbs", v.carbsG], ["Fat", v.fatG]] as const).map(([label, value]) => (
      <div key={label}><dt className="text-sm text-muted-foreground">{label}</dt><dd className="font-semibold">{grams(value)}</dd></div>
    ))}
  </dl>
);
