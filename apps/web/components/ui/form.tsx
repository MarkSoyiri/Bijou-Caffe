import type { FormHTMLAttributes, ReactNode } from "react";

export function Form({ className = "", ...props }: FormHTMLAttributes<HTMLFormElement>) {
  return <form className={`space-y-4 ${className}`} {...props} />;
}

export function Field({ label, children, error }: { label?: string; children: ReactNode; error?: string }) {
  return (
    <div className="space-y-1">
      {label && <div className="text-sm font-medium text-bijou-espresso">{label}</div>}
      {children}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
