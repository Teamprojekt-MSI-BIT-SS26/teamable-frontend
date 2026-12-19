import { isApiError } from "@/app/(providers)/query-client-provider"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { ReloadIcon } from "@radix-ui/react-icons"
import { AlertCircle, Inbox } from "lucide-react"
import React from "react"

type StateMessageProps = {
  title: string;
  description?: React.ReactNode;
  // buttons or links that lead the user out of this state
  actions?: React.ReactNode;
  variant?: "error" | "empty";
  className?: string;
};

/**
 * Shown instead of an empty page or an empty table: tells the user what
 * happened and what they can do next.
 */
export const StateMessage = ({
  title,
  description,
  actions,
  variant = "empty",
  className,
}: StateMessageProps) => {
  const Icon = variant === "error" ? AlertCircle : Inbox
  return (
    <div
      role={variant === "error" ? "alert" : undefined}
      className={cn(
        "flex flex-col items-center justify-center gap-3 px-6 py-12 text-center",
        className,
      )}
    >
      <Icon
        aria-hidden
        className={cn(
          "h-8 w-8",
          variant === "error" ? "text-destructive" : "text-muted-foreground",
        )}
      />
      <p className="text-base font-semibold">{title}</p>
      {description && (
        <div className="max-w-[55ch] text-sm text-muted-foreground leading-relaxed">
          {description}
        </div>
      )}
      {actions && (
        <div className="mt-2 flex flex-wrap justify-center gap-2">{actions}</div>
      )}
    </div>
  )
}

export const LoadingState = ({
  label = "Loading...",
  className,
}: {
  label?: string;
  className?: string;
}) => (
  <div
    role="status"
    className={cn(
      "flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground",
      className,
    )}
  >
    <ReloadIcon aria-hidden className="h-4 w-4 animate-spin" />
    {label}
  </div>
)

/**
 * Error message for data that could not be loaded. Explains the most likely
 * cause and offers a retry.
 */
export const LoadErrorState = ({
  what,
  error,
  onRetry,
  actions,
}: {
  // what could not be loaded, e.g. "the students"
  what: string;
  error: unknown;
  onRetry?: () => void;
  actions?: React.ReactNode;
}) => {
  const noAccess = isApiError(error, 401, 403)
  const notFound = isApiError(error, 404)
  return (
    <StateMessage
      variant="error"
      title={`We couldn't load ${what}`}
      description={
        noAccess
          ? "Your session may have expired. Please open Teamable again from your course."
          : notFound
            ? "It may have been deleted, or the link is out of date."
            : "Please check your internet connection and try again. If the problem persists, contact the Teamable team."
      }
      actions={
        <>
          {onRetry && !notFound && (
            <Button variant="outline" onClick={onRetry}>
              Try again
            </Button>
          )}
          {actions}
        </>
      }
    />
  )
}
