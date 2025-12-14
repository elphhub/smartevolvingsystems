import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground",
        outline: 
          "text-foreground",
        glass:
          "bg-card/60 backdrop-blur-xl border-primary/30 text-foreground",
        success:
          "border-transparent bg-[hsl(142_76%_45%/0.2)] text-[hsl(142_76%_45%)] border-[hsl(142_76%_45%/0.3)]",
        warning:
          "border-transparent bg-[hsl(38_92%_50%/0.2)] text-[hsl(38_92%_50%)] border-[hsl(38_92%_50%/0.3)]",
        info:
          "border-transparent bg-primary/20 text-primary border-primary/30",
        processing:
          "border-transparent bg-secondary/20 text-secondary border-secondary/30 animate-pulse",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
