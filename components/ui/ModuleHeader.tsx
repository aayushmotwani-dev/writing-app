/** The top of every module: name, purpose, and its tools on the right. */
export default function ModuleHeader({ title, subtitle, children }: { title: string; subtitle: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="font-serif text-[2.1rem] leading-none font-medium tracking-[-0.02em] text-foreground">{title}</h1>
        <p className="mt-2 text-sm text-muted">{subtitle}</p>
      </div>
      {children && <div className="flex min-w-0 flex-wrap items-center gap-3">{children}</div>}
    </header>
  );
}
