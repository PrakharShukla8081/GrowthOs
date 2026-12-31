import { Utensils } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CustomFoodActions, NewCustomFood } from "@/components/nutrition/custom-foods";
import { kcal, macroText } from "@/components/nutrition/macros";
import { Card } from "@/components/ui/card";
import { EmptyState, PageHeader } from "@/components/ui/states";
import { formatNumber } from "@/lib/format";
import { UNITS } from "@/lib/nutrition";
import { listCustomFoods } from "@/server/services/food";
import { requireUser } from "@/server/session";

export const metadata: Metadata = { title: "My foods" };

export default async function MyFoodsPage({ searchParams }: PageProps<"/app/nutrition/foods">) {
  const user = await requireUser();
  const [foods, query] = await Promise.all([listCustomFoods(user.id), searchParams]);
  return (
    <>
      <Link href="/app/nutrition" className="inline-block py-1 text-sm font-medium text-primary underline-offset-4 hover:underline">Back to diary</Link>
      <PageHeader title="My foods" description="Home recipes and packets that aren't in the search. Only you can see them." action={<NewCustomFood open={query.new === "1"} />} />
      {foods.length === 0 ? (
        <EmptyState icon={Utensils} title="No foods of your own yet"><p>Add a food once, and it will show up in search from then on.</p></EmptyState>
      ) : (
        <Card>
          <ul className="divide-y">
            {foods.map((f) => (
              <li key={f.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="min-w-0 flex-1"><p className="break-words font-medium">{f.name}</p><p className="text-sm text-muted-foreground">{formatNumber(f.baseQuantity)} {UNITS[f.baseUnit]}: {kcal(f.calories)}</p><p className="text-sm text-muted-foreground">{macroText(f)}</p></div>
                <CustomFoodActions food={f} />
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
