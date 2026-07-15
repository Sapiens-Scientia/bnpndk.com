const projects = [
  {
    name: "Sapiens Scientia",
    url: "https://sapiensscientia.org",
    domain: "sapiensscientia.org",
  },
];

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-3xl flex-col px-6 py-12 sm:px-10 sm:py-20">
      <header className="flex items-center justify-between border-b border-black/10 pb-5">
        <span className="text-sm font-semibold tracking-tight">
          bnpndk
        </span>
        <span className="font-mono text-xs text-black/45">bnpndk.com</span>
      </header>

      <section className="flex flex-1 flex-col justify-center py-24">
        <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-black/45">
          Selected work
        </p>
        <h1 className="max-w-xl text-5xl font-medium leading-[1.05] tracking-[-0.045em] sm:text-7xl">
          Projects on the internet.
        </h1>

        <ul className="mt-16 border-t border-black/10">
          {projects.map((project, index) => (
            <li key={project.url}>
              <a
                className="group grid grid-cols-[2rem_1fr_auto] items-center gap-3 border-b border-black/10 py-6 transition-colors hover:bg-black/[0.025] sm:grid-cols-[3rem_1fr_auto]"
                href={project.url}
                target="_blank"
                rel="noreferrer"
              >
                <span className="font-mono text-xs text-black/35">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-xl font-medium tracking-tight sm:text-2xl">
                  {project.name}
                </span>
                <span className="hidden items-center gap-3 font-mono text-xs text-black/45 sm:flex">
                  {project.domain}
                  <span
                    aria-hidden="true"
                    className="text-base transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  >
                    ↗
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <footer className="border-t border-black/10 pt-5 font-mono text-xs text-black/45">
        <p>Independent work, collected here.</p>
      </footer>
    </main>
  );
}
