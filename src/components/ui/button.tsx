import type { ComponentProps } from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border-2 border-brutal text-sm font-extrabold shadow-brutal transition-transform active:translate-x-[2px] active:translate-y-[2px] active:shadow-none focus-visible:outline-2 focus-visible:outline-offset-4 disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      size: { default: "px-4 py-2", icon: "size-11 shrink-0 p-0" },
      variant: {
        default: "bg-primary text-primary-foreground shadow-brutal",
        outline: "bg-card text-card-foreground",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export function Button({ asChild, className, variant, size, ...props }: ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : "button";
  return <Component className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
