import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default: "border-transparent bg-primary text-primary-foreground hover:bg-primary/80",
        secondary: "border-transparent bg-secondary text-secondary-foreground hover:bg-secondary/80",
        destructive:
          "border-transparent bg-destructive/10 text-destructive hover:bg-destructive/20 focus:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
        success:
          "border-transparent bg-success/10 text-success hover:bg-success/20 focus:ring-success/20 dark:bg-success/20 dark:hover:bg-success/30",
        warning:
          "border-transparent bg-warning/10 text-warning hover:bg-warning/20 focus:ring-warning/20 dark:bg-warning/20 dark:hover:bg-warning/30",
        info:
          "border-transparent bg-info/10 text-info hover:bg-info/20 focus:ring-info/20 dark:bg-info/20 dark:hover:bg-info/30",
        outline: "text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => (
    <div ref={ref} className={cn(badgeVariants({ variant }), className)} {...props} />
  )
)
Badge.displayName = "Badge"

export { Badge, badgeVariants }
