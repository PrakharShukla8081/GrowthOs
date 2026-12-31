import { cva, type VariantProps } from "class-variance-authority";
import { LoaderCircle } from "lucide-react";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-control text-sm font-medium whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border border-input/60 bg-surface hover:bg-surface-2",
        ghost: "hover:bg-surface-2",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        link: "h-auto! px-0! text-primary underline-offset-4 hover:underline",
      },
      size: { default: "h-11 px-4 md:h-10", lg: "h-12 px-6 text-base", icon: "size-11 md:size-10" },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

type Props = ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean; loading?: boolean };

/** `loading` also disables the button, which stops double submits. */
export function Button({ className, variant, size, asChild, loading, disabled, children, ...props }: Props) {
  const cls = cn(buttonVariants({ variant, size }), className);
  if (asChild) return <Slot.Root className={cls} {...props}>{children}</Slot.Root>;
  return (
    <button type="button" className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading && <LoaderCircle className="animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
