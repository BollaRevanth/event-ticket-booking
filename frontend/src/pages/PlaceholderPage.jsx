export default function PlaceholderPage({ title, description, Icon }) {
  return (
    <main className="mx-auto max-w-[1440px] px-5 pt-10 sm:px-8 sm:pt-14 lg:px-12">
      <section className="max-w-3xl rounded-3xl border border-line bg-panel p-7 sm:p-10">
        <span className="mb-5 grid size-11 place-items-center rounded-xl bg-accent-soft text-accent">
          <Icon size={23} aria-hidden="true" />
        </span>
        <h1 className="font-display text-4xl font-bold tracking-[-0.05em] sm:text-5xl">{title}</h1>
        <p className="mt-3 text-muted">{description}</p>
      </section>
    </main>
  );
}
