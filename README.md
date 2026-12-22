# Hopshot

**A free, open-source screenshot app for Mac and Windows.** Press a hotkey, select an area, and the capture lands on a small floating shelf. Drag it into any app or website, copy it, or send it to your phone. Screenshots clean themselves up after an hour, a day or a week (your choice); pin the ones you want to keep.

- Website: [hopshot.xyz](https://hopshot.xyz)
- Download: [app.hopshot.xyz/download](https://app.hopshot.xyz/download) (Windows 10/11, macOS 13+)
- License: [MIT](LICENSE)

Hopshot used to be a paid app. It is now free, with every feature included for everyone, and is no longer actively developed. Issues and pull requests are welcome, but replies may be slow.

## What's in the repo

```
apps/desktop      Tauri v2 app (React UI in src/, Rust in src-tauri/)
apps/web          Astro site: download page, /d/:id viewer, /pair, /app phone PWA
services/api      Cloudflare Worker (Hono) + D1 + R2 + Durable Objects
packages/crypto   HOP1 encryption envelope in TS + test vectors (shared with Rust)
packages/shared   API types + limits loader
config/limits.json   the one place usage limits live
marketing/site    static site deployed to hopshot.xyz
```

Phone sends and pairing are end-to-end encrypted: images are encrypted on the device, keys travel only in URL fragments, and the server stores only ciphertext. See `docs/ARCHITECTURE.md`.

## Build it

```bash
pnpm i                         # install all workspaces
pnpm -F desktop tauri dev      # run the desktop app
pnpm -F desktop tauri build    # release build for this OS
pnpm -F api dev                # API locally (wrangler, local D1/R2)
pnpm -F web dev                # web app locally
```

Tests: `pnpm -F api test`, `pnpm -F web test`, `pnpm -F crypto test`, and `cargo test` in `apps/desktop/src-tauri`. `CLAUDE.md` has the project's working rules, and `PRD.md`, `docs/ARCHITECTURE.md` and `docs/DESIGN.md` describe how it was designed (they still mention the old paid plans in places).

## Self-hosting

The desktop app talks to `https://api.hopshot.xyz` for phone sends and pairing. To run your own backend, deploy `services/api` to your Cloudflare account (see `docs/DEPLOY.md`) and run the app with the `HOPSHOT_API_BASE` environment variable set to your Worker's `/v1` URL (see `apps/desktop/src-tauri/src/cloud/client.rs`).
