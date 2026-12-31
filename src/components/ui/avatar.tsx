import Image from "next/image";
import { cn, initials } from "@/lib/utils";

/** Decorative: always shown beside or inside something that already names the user. */
export function Avatar({ name, image, className, size = 40 }: { name: string; image: string | null; className?: string; size?: number }) {
  return (
    <span
      aria-hidden
      className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary-soft font-semibold text-primary", className)}
      style={{ width: size, height: size, fontSize: size * 0.38 }}
    >
      {image ? <Image src={image} alt="" width={size} height={size} className="size-full object-cover" /> : initials(name)}
    </span>
  );
}
