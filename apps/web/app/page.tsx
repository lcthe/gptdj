const queue = [
  { title: "If", artist: "Bread", duration: "04:18", state: "Playing" },
  { title: "Quiet Loops for Reading", artist: "GPTDJ", duration: "06:42", state: "Queued" },
  { title: "Night Shift Soft Beats", artist: "GPTDJ", duration: "05:31", state: "Queued" },
  { title: "Low Vocal Study Session", artist: "GPTDJ", duration: "07:08", state: "Queued" }
];

const chat = [
  {
    speaker: "Claudio",
    meta: "AI DJ",
    body:
      "It is late on Monday, and your focus curve is still strong. I picked a gentle acoustic opener, then I will glide into low-vocal textures for the next 90 minutes."
  },
  {
    speaker: "You",
    meta: "Listener",
    body: "Keep it calm, low lyric density, and stretch it into a two-hour study plan."
  },
  {
    speaker: "Claudio",
    meta: "AI DJ",
    body:
      "Done. I am extending the queue with softer transitions, lighter percussion, and a slower exit for the final 20 minutes."
  }
];

const scenes = [
  { name: "Study", hint: "Low vocals · soft focus", active: true },
  { name: "Deep Work", hint: "Sharper pulse · longer ramps", active: false },
  { name: "Late Night", hint: "Dim textures · slower tempo", active: false },
  { name: "Mood Reset", hint: "Warm air · emotional lift", active: false }
];

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-ink text-white">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(111,255,199,0.12),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(128,110,255,0.12),transparent_26%),radial-gradient(circle_at_bottom_left,rgba(244,177,131,0.08),transparent_22%)]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-[1480px] flex-col px-4 py-4 sm:px-6 lg:px-8">
        <section className="radio-shell flex min-h-[calc(100vh-2rem)] flex-col overflow-hidden rounded-[30px] border border-white/10 bg-[rgba(8,9,14,0.78)] shadow-[0_20px_80px_rgba(0,0,0,0.55)]">
          <header className="border-b border-white/10 px-4 py-4 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-glow/40 bg-white/5 shadow-[0_0_20px_rgba(111,255,199,0.18)]">
                  <span className="font-mono text-sm text-glow">GJ</span>
                </div>
                <div>
                  <div className="flex items-center gap-3">
                    <h1 className="font-display text-3xl tracking-[0.12em] text-white sm:text-4xl">
                      GPTDJ
                    </h1>
                    <span className="rounded-full border border-glow/30 bg-glow/10 px-3 py-1 text-[10px] uppercase tracking-[0.35em] text-glow">
                      Online
                    </span>
                  </div>
                  <p className="mt-1 text-xs uppercase tracking-[0.32em] text-white/35">
                    AI music radio control room
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-xs uppercase tracking-[0.28em] text-white/70 transition hover:border-glow/40 hover:text-glow">
                  Login
                </button>
                <div className="flex rounded-full border border-white/10 bg-white/5 p-1">
                  <button className="rounded-full bg-white px-4 py-2 text-xs uppercase tracking-[0.24em] text-black">
                    Dark
                  </button>
                  <button className="rounded-full px-4 py-2 text-xs uppercase tracking-[0.24em] text-white/40">
                    Light
                  </button>
                </div>
              </div>
            </div>
          </header>

          <div className="grid flex-1 gap-0 xl:grid-cols-[minmax(0,1.65fr)_390px]">
            <section className="border-b border-white/10 xl:border-b-0 xl:border-r xl:border-white/10">
              <div className="grid h-full grid-rows-[auto_auto_1fr_auto]">
                <div className="border-b border-white/10 px-4 py-5 sm:px-6 lg:px-8">
                  <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
                    <div>
                      <p className="font-mono text-[11px] uppercase tracking-[0.42em] text-glow">
                        Claudio FM
                      </p>
                      <p className="mt-3 max-w-2xl text-sm leading-7 text-white/58">
                        A 24-hour AI radio station that watches your context, listens to your
                        prompts, and reshapes the queue like a live DJ.
                      </p>
                    </div>
                    <div className="rounded-[26px] border border-white/10 bg-black/20 px-5 py-4 text-right">
                      <p className="font-dot text-[72px] leading-none text-white sm:text-[108px]">
                        21:11
                      </p>
                      <p className="mt-2 text-xs uppercase tracking-[0.38em] text-white/45">
                        Monday · 30 Apr 2028
                      </p>
                      <div className="mt-3 flex items-center justify-end gap-2 text-[11px] uppercase tracking-[0.34em] text-glow">
                        <span className="h-2 w-2 rounded-full bg-glow shadow-[0_0_12px_rgba(111,255,199,0.9)]" />
                        On Air
                      </div>
                    </div>
                  </div>
                </div>

                <div className="border-b border-white/10 px-4 py-4 sm:px-6 lg:px-8">
                  <div className="grid gap-4 lg:grid-cols-[130px_minmax(0,1fr)]">
                    <div className="music-cover flex min-h-[130px] items-center justify-center rounded-[26px] border border-white/10 bg-black/30">
                      <div className="flex h-16 w-16 items-center justify-center rounded-full border border-glow/35 bg-glow/10 font-mono text-glow">
                        IF
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-[26px] border border-white/10 bg-black/20 px-5 py-5">
                      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <p className="text-xs uppercase tracking-[0.34em] text-white/40">
                            Now playing
                          </p>
                          <h2 className="mt-2 text-3xl font-semibold text-white">If</h2>
                          <p className="mt-1 text-sm text-white/45">Bread · acoustic · warm focus</p>
                        </div>
                        <div className="flex gap-2">
                          <button className="control-btn">◀</button>
                          <button className="control-btn control-btn-primary">▶</button>
                          <button className="control-btn">▶▶</button>
                          <button className="control-btn">♡</button>
                        </div>
                      </div>

                      <div className="mt-5">
                        <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.25em] text-white/35">
                          <span>00:18</span>
                          <span>04:18</span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-white/10">
                          <div className="h-2 w-[16%] rounded-full bg-glow shadow-[0_0_18px_rgba(111,255,199,0.7)]" />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid min-h-0 gap-0 lg:grid-cols-[minmax(0,1.08fr)_0.92fr]">
                  <div className="border-b border-white/10 px-4 py-5 sm:px-6 lg:border-b-0 lg:border-r lg:border-white/10 lg:px-8">
                    <div className="mb-4 flex items-center justify-between">
                      <div>
                        <p className="text-xs uppercase tracking-[0.38em] text-white/38">Live booth</p>
                        <h3 className="mt-2 font-display text-2xl tracking-[0.08em] text-white">
                          AI DJ Feed
                        </h3>
                      </div>
                      <span className="rounded-full border border-glow/25 bg-glow/8 px-3 py-1 text-[10px] uppercase tracking-[0.32em] text-glow">
                        Connected
                      </span>
                    </div>

                    <div className="space-y-4">
                      {chat.map((item) => (
                        <article
                          key={`${item.speaker}-${item.body}`}
                          className={`rounded-[24px] border px-4 py-4 ${
                            item.speaker === "Claudio"
                              ? "border-white/10 bg-white/5"
                              : "border-accent/20 bg-[rgba(244,177,131,0.06)]"
                          }`}
                        >
                          <div className="mb-3 flex items-center justify-between">
                            <div>
                              <p className="text-xs uppercase tracking-[0.3em] text-white/38">
                                {item.meta}
                              </p>
                              <p className="mt-1 text-sm font-medium text-white">{item.speaker}</p>
                            </div>
                            <span className="text-[10px] uppercase tracking-[0.28em] text-white/28">
                              21:11
                            </span>
                          </div>
                          <p className="text-sm leading-7 text-white/68">{item.body}</p>
                        </article>
                      ))}
                    </div>
                  </div>

                  <div className="flex min-h-0 flex-col px-4 py-5 sm:px-6 lg:px-8">
                    <div>
                      <p className="text-xs uppercase tracking-[0.38em] text-white/38">Current plan</p>
                      <h3 className="mt-2 font-display text-2xl tracking-[0.08em] text-white">
                        Study Arc
                      </h3>
                      <p className="mt-3 text-sm leading-7 text-white/58">
                        Two hours, low lyric density, soft transitions, slightly dimmed energy after
                        the first 45 minutes.
                      </p>
                    </div>

                    <div className="mt-5 grid gap-3">
                      {scenes.map((scene) => (
                        <button
                          key={scene.name}
                          className={`rounded-[22px] border px-4 py-4 text-left transition ${
                            scene.active
                              ? "border-glow/45 bg-glow/10 text-white shadow-[0_0_24px_rgba(111,255,199,0.08)]"
                              : "border-white/10 bg-black/20 text-white/70 hover:border-glow/20 hover:text-white"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-medium">{scene.name}</span>
                            {scene.active ? (
                              <span className="text-[10px] uppercase tracking-[0.28em] text-glow">
                                Live
                              </span>
                            ) : null}
                          </div>
                          <p className="mt-2 text-xs uppercase tracking-[0.25em] text-white/38">
                            {scene.hint}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/10 px-4 py-4 sm:px-6 lg:px-8">
                  <div className="flex gap-3">
                    <input
                      className="radio-input flex-1"
                      placeholder="Say something to the DJ... e.g. make this gentler for late-night reading."
                    />
                    <button className="radio-send">→</button>
                  </div>
                </div>
              </div>
            </section>

            <aside className="flex min-h-0 flex-col">
              <div className="border-b border-white/10 px-4 py-5 sm:px-6">
                <p className="text-xs uppercase tracking-[0.38em] text-white/38">Queue</p>
                <h3 className="mt-2 font-display text-2xl tracking-[0.08em] text-white">
                  Tonight's Rotation
                </h3>
              </div>

              <div className="flex-1 space-y-3 overflow-auto px-4 py-4 sm:px-6">
                {queue.map((item, index) => (
                  <article
                    key={`${item.title}-${index}`}
                    className={`rounded-[24px] border p-4 ${
                      index === 0
                        ? "border-glow/35 bg-glow/8 shadow-[0_0_18px_rgba(111,255,199,0.06)]"
                        : "border-white/10 bg-black/20"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.3em] text-white/35">
                          {item.state}
                        </p>
                        <h4 className="mt-2 truncate text-sm font-medium text-white">{item.title}</h4>
                        <p className="mt-1 text-xs uppercase tracking-[0.22em] text-white/38">
                          {item.artist}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-mono text-xs text-white/35">0{index + 1}</p>
                        <p className="mt-3 font-mono text-xs text-white/45">{item.duration}</p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <div className="border-t border-white/10 px-4 py-5 sm:px-6">
                <div className="rounded-[24px] border border-white/10 bg-black/20 p-4">
                  <p className="text-xs uppercase tracking-[0.3em] text-white/36">Station status</p>
                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                    <div>
                      <p className="text-white/35">Listeners</p>
                      <p className="mt-1 font-mono text-xl text-white">014</p>
                    </div>
                    <div>
                      <p className="text-white/35">Mode</p>
                      <p className="mt-1 font-mono text-xl text-glow">Study</p>
                    </div>
                    <div>
                      <p className="text-white/35">Weather</p>
                      <p className="mt-1 font-mono text-xl text-white">Rain</p>
                    </div>
                    <div>
                      <p className="text-white/35">Latency</p>
                      <p className="mt-1 font-mono text-xl text-white">42ms</p>
                    </div>
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
