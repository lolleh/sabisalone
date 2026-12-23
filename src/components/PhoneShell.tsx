import type { ReactNode } from "react"
import { StatusBar } from "@/components/Illustrations"

export function PhoneShell({
  children,
  statusTone = "dark",
  className = "",
}: {
  children: ReactNode
  statusTone?: "light" | "dark" | "transparent"
  className?: string
}) {
  return (
    <div className="stage">
      <div className={`phone-shell ${className}`}>
        <div
          className={
            statusTone === "dark"
              ? "statusbar-dark"
              : statusTone === "light"
                ? "statusbar-light"
                : "statusbar-transparent"
          }
        >
          <StatusBar dark={statusTone !== "light"} />
        </div>
        {children}
      </div>
    </div>
  )
}
