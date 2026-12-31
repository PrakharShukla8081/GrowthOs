import Link from "next/link";
import { Article } from "@/components/marketing/article";
import { Button } from "@/components/ui/button";
import { Card, CardTitle } from "@/components/ui/card";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({ title: "Pricing", description: "GrowthOS is free during its initial launch. No card is needed to sign up.", path: "/pricing" });

export default function PricingPage() {
  return (
    <Article title="Free during launch" intro="Every feature that has been released is included. There is nothing to pay and no card to enter.">
      <div className="grid max-w-4xl gap-5 md:grid-cols-2">
        <Card className="border-primary">
          <CardTitle>Launch plan</CardTitle>
          <p className="mt-3 font-display text-4xl font-semibold">Free</p>
          <p className="mt-3 text-muted-foreground">Your own private workspace and each new feature as it is released.</p>
          <Button asChild className="mt-6 w-full"><Link href="/signup">Create account</Link></Button>
        </Card>
        <Card>
          <CardTitle>Paid plans</CardTitle>
          <p className="mt-3 text-muted-foreground">Not decided yet. If paid plans are introduced, their prices and what they include will be listed on this page first.</p>
        </Card>
      </div>
    </Article>
  );
}
