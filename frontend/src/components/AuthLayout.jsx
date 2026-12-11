export default function AuthLayout({ title, description, children }) {
  return (
    <main className="auth-layout mx-auto grid max-w-[1440px] items-stretch px-5 sm:px-8 lg:px-12">
      <section className="mx-auto flex w-full max-w-[32rem] flex-col justify-center py-2 lg:px-6" aria-labelledby="auth-title">
        <h1 id="auth-title" className="font-display text-[clamp(2.65rem,4.1vw,4.15rem)] leading-[1.02] font-bold tracking-[-0.07em]">{title}</h1>
        <p className="mt-3 max-w-sm leading-relaxed text-muted">{description}</p>
        {children}
      </section>
      <aside className="auth-visual relative isolate flex min-h-52 items-end overflow-hidden rounded-[1.5rem] bg-[#251813] text-white sm:min-h-64 lg:order-first lg:min-h-[42rem]">
        <img src="/images/encore-concert.webp" className="absolute inset-0 -z-20 size-full object-cover" alt="" fetchPriority="high" />
        <div className="auth-shade absolute inset-0 -z-10" />
        <div className="px-6 pb-7 sm:px-9 sm:pb-9 lg:px-11 lg:pb-11">
          <p className="max-w-[9ch] font-display text-[clamp(2.2rem,5vw,5rem)] leading-[0.94] font-bold tracking-[-0.07em]">
            Find your next event.
          </p>
          <p className="mt-3 max-w-xs text-sm text-orange-50/90 sm:mt-4 lg:text-base">
            Concerts, conferences, sports and theatre.
          </p>
        </div>
      </aside>
    </main>
  );
}
