import * as React from "react"
import { cn } from "@/src/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "tierA" | "tierB" | "tierC" | "default";
  className?: string;
  children?: React.ReactNode;
}

export function Badge({ className, variant = "default", ...props }: BadgeProps) {
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
        {
          "bg-primary/10 text-primary border border-primary/20": variant === "tierA",
          "bg-blue-100 text-blue-700 border border-blue-200": variant === "tierB",
          "bg-gray-100 text-gray-700 border border-gray-200": variant === "tierC",
          "bg-gray-100 text-gray-900 border border-gray-200": variant === "default",
        },
        className
      )}
      {...props}
    />
  )
}
