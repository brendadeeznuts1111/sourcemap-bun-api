# SMD – downstream improvements from Bun v1.3

*These benefits arrive automatically when you run the tool on Bun ≥ 1.3.*

## Performance

- **10-30% less JavaScript heap** (better GC scheduling)
- **`Bun.write` of every `.map` file now uses the macOS I/O thread-pool** → **60% faster on Apple silicon**
- **DNS prefetch hits are 40× faster** (AbortSignal.timeout rewrite)
- **Concurrent test-suite** (`bun test --concurrent`) finishes **2-3× quicker**

## Stability

- **Fixed GC over-scheduling** → idle CPU usage drops to zero while `--watch` is waiting
- **All `node:fs` operations** (mkdir, stat, readFile) now handle `EINTR` correctly – no more spurious failures on slow NFS drives
- **Native addon lock-out flag available**:
  ```bash
  bun --no-addons ./scripts/source-map-discovery.ts
  ```

## Developer-experience

- **Async stack traces** – when a fetch or parse throws you now see the **original** call site, not "async anonymous"
- **`--console-depth=5` flag** for deeper inspection of the in-memory index
- **`BUN_OPTIONS="--watch --hot"`** can be set once in CI instead of repeating flags

## Bundle / deploy

- **`bun build --compile ./src/cli.ts --outfile smd-binary`** produces a **single 45 MB executable** that contains the whole tool + runtime; copy to any Linux / macOS / Windows box and run `./smd-binary --version` – no Node, no Docker, no deps.

---

*(We did not bump our own version number; just re-install with `bun upgrade` and you inherit all of the above.)*

**That's it—upgrade Bun, get a faster `smd` for free.**
