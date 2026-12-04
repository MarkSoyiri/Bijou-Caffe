import { AlertTriangle } from "lucide-react";
import { Button } from "./button";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ title = "Something went wrong", message = "Please try again.", onRetry }: ErrorStateProps) {
  return (
    <div className="surface flex flex-col items-start gap-4 p-7 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-4">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
          <AlertTriangle size={18} />
        </span>
        <div>
          <h2 className="font-display text-2xl text-brand-black">{title}</h2>
          <p className="mt-1 text-sm leading-6 text-muted">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button onClick={onRetry} variant="outline" size="sm">
          Try again
        </Button>
      )}
    </div>
  );
}
