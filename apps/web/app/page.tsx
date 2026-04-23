const queue = [
  "Warm Focus Intro",
  "Quiet Loops for Reading",
  "Night Shift Soft Beats",
  "Low Vocal Study Session"
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-ink text-white">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col gap-6 px-4 py-6 lg:px-8">
        <header className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.4em] text-glow">On Air</p>
              <h1 className="mt-2 text-3xl font-semibold">GPTDJ Radio</h1>
              <p className="mt-2 max-w-2xl text-sm text-white/60">
                A PWA-style control room for AI-assisted music sessions, queue planning, and
                scene-based playback.
              </p>
            </div>
            <div className="text-right font-mono">
              <p className="text-5xl">21:11</p>
              <p className="mt-2 text-xs uppercase tracking-[0.3em] text-white/50">Monday</p>
            </div>
          </div>
        </header>

        <section className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-3xl border border-white/10 bg-panel p-5 shadow-[0_0_60px_rgba(116,247,197,0.08)]">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.35em] text-white/50">
                  Now Playing
                </p>
                <h2 className="mt-2 text-2xl font-semibold">If · Bread</h2>
                <p className="mt-1 text-sm text-white/50">Scene: Study / Low vocal / Light focus</p>
              </div>
              <div className="rounded-full border border-glow/40 px-4 py-2 text-sm text-glow">
                LIVE
              </div>
            </div>

            <div className="mt-6 grid gap-4 rounded-2xl border border-white/10 bg-black/20 p-4 md:grid-cols-[120px_1fr]">
              <div className="flex h-[120px] items-center justify-center rounded-2xl border border-dashed border-accent/40 text-accent/70">
                Cover
              </div>
              <div className="flex flex-col justify-between">
                <p className="text-sm leading-7 text-white/70">
                  "You are studying now. I picked calm, airy tracks with low lyric density and a
                  steady rhythm. If you want, I can extend this into a 2-hour focus plan."
                </p>
                <div className="flex gap-3 pt-4">
                  <button className="rounded-full border border-white/15 px-4 py-2 text-sm">Prev</button>
                  <button className="rounded-full bg-glow px-5 py-2 text-sm font-medium text-black">
                    Play
                  </button>
                  <button className="rounded-full border border-white/15 px-4 py-2 text-sm">Next</button>
                </div>
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-black/20 p-4">
              <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/50">Ask The DJ</p>
              <div className="mt-3 flex gap-3">
                <input
                  className="flex-1 rounded-2xl border border-white/10 bg-transparent px-4 py-3 text-sm outline-none placeholder:text-white/30"
                  placeholder="I'm working for the next 90 minutes, give me a sharper queue."
                />
                <button className="rounded-2xl bg-accent px-4 py-3 text-sm font-medium text-black">
                  Send
                </button>
              </div>
            </div>
          </div>

          <aside className="space-y-6">
            <section className="rounded-3xl border border-white/10 bg-panel p-5">
              <p className="font-mono text-xs uppercase tracking-[0.35em] text-white/50">Queue</p>
              <ul className="mt-4 space-y-3">
                {queue.map((item, index) => (
                  <li
                    key={item}
                    className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-3 text-sm"
                  >
                    <span>{item}</span>
                    <span className="font-mono text-white/35">0{index + 1}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border border-white/10 bg-panel p-5">
              <p className="font-mono text-xs uppercase tracking-[0.35em] text-white/50">Starter Scenarios</p>
              <div className="mt-4 grid gap-3">
                {["Study", "Deep Work", "Late Night", "Mood Reset"].map((scene) => (
                  <button
                    key={scene}
                    className="rounded-2xl border border-white/10 px-4 py-3 text-left text-sm transition hover:border-glow/40 hover:text-glow"
                  >
                    {scene}
                  </button>
                ))}
              </div>
            </section>
          </aside>
        </section>
      </div>
    </main>
  );
}

