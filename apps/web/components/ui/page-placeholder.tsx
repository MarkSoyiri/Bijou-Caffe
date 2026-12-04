interface PagePlaceholderProps {
  title: string;
  description: string;
  portal: "Customer" | "Admin" | "Rider" | "Auth";
}

export function PagePlaceholder({ title, description, portal }: PagePlaceholderProps) {
  return (
    <section className="mx-auto max-w-5xl px-6 py-16">
      <p className="text-xs uppercase tracking-[0.2em] text-bijou-green font-semibold">{portal} Portal</p>
      <h1 className="mt-3 font-display text-4xl md:text-5xl tracking-tight text-bijou-black">{title}</h1>
      <p className="mt-4 max-w-2xl text-bijou-espresso/80">{description}</p>
      <div className="mt-8 rounded-xl border border-bijou-cream bg-bijou-cream/20 p-6 text-sm text-bijou-espresso/80">
        Foundation placeholder — this route is wired into the Phase 1 architecture and will be implemented in a later phase.
      </div>
    </section>
  );
}
