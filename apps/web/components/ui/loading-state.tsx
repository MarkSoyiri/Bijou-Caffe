export function LoadingState({ message = "Loading..." }: { message?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-20 text-sm text-muted" role="status" aria-live="polite">
      <span className="relative flex h-5 w-5 items-center justify-center">
        <span className="absolute inset-0 animate-ping rounded-full bg-accent/20" />
        <span className="h-3 w-3 animate-spin rounded-full border-2 border-brand-black/10 border-t-accent" />
      </span>
      <span className="font-medium tracking-wide">{message}</span>
    </div>
  );
}
