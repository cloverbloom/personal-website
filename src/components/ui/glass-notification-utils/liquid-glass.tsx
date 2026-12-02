import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Preview stand-in. The 21st.dev registry for glass-notification does not
 * publish LiquidGlass without an API key, so this recreates the frosted surface
 * the notification expects.
 */
type LiquidGlassProps = React.ComponentProps<"div"> & {
  variant?: "default" | "frosted";
};

const LiquidGlass = React.forwardRef<HTMLDivElement, LiquidGlassProps>(function LiquidGlass(
  { className, variant = "default", style, children, ...props },
  ref,
) {
  const frosted = variant === "frosted";

  return (
    <div
      ref={ref}
      data-slot="liquid-glass"
      data-variant={variant}
      className={cn("relative isolate overflow-hidden", className)}
      style={{
        background: frosted ? "var(--glass-tint-frosted)" : "var(--glass-tint)",
        backdropFilter: frosted ? "blur(24px) saturate(180%)" : "blur(16px) saturate(180%)",
        WebkitBackdropFilter: frosted ? "blur(24px) saturate(180%)" : "blur(16px) saturate(180%)",
        boxShadow: "var(--glass-rim), var(--glass-shadow)",
        ...style,
      }}
      {...props}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 top-0 h-px"
        style={{ background: "var(--glass-highlight)" }}
      />
      {children}
    </div>
  );
});

export { LiquidGlass };
