import { appIcon } from "@/lib/app-icon";

const ICONS: Record<string, () => Response> = {
  "icon-192.png": () => appIcon(192, { round: true }),
  "icon-512.png": () => appIcon(512, { round: true }),
  // Phones crop these, so the logo stays inside the safe middle area.
  "maskable-512.png": () => appIcon(512, { fill: 0.56 }),
  "badge.png": () => appIcon(96, { fill: 0.9, clear: true }),
};
export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(ICONS).map((icon) => ({ icon }));
export async function GET(_req: Request, { params }: RouteContext<"/pwa/[icon]">) {
  return ICONS[(await params).icon]!();
}
