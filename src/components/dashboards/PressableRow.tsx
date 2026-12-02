"use client";

import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface PressableRowProps {
  onPress: () => void;
  children: ReactNode;
  className?: string;
}

/**
 * A whole dashboard row that is itself the action (no separate button).
 */
export default function PressableRow({
  onPress,
  children,
  className,
}: PressableRowProps) {
  return (
    <button
      type="button"
      onClick={onPress}
      className={cn(
        "group flex w-full items-center justify-between gap-3 rounded-lg p-3 text-left transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
      <ChevronRight
        aria-hidden="true"
        className="h-4 w-4 shrink-0 text-muted-foreground group-hover:text-foreground"
      />
    </button>
  );
}
