# lzvoxd-frontend

[English](./README.md) | [简体中文](./README_zh-CN.md) | [繁體中文](./README_zh-TW.md) | [日本語](./README_ja-JP.md)

Frontend web interface for **lzvoxd**, built with **React 19**, **Vite**, **Tailwind CSS v4**, and **[Liquid Glass UI](https://liquidglass.onemorethink.dev/llms.txt)** (WebGL2 glass refraction with accessible CSS fallback).

## Features

- Runtime configuration via `config.json` (`apiUrl` and `siteName`) without rebuilding
- Liquid Glass UI login screen with responsive layout and reduced-motion/CSS fallback
- Transparent WebP icon sprite atlases (≤ 512×512 px per pack/style) generated from local FontAwesome SVGs
- Go-style package and visibility conventions (`<pkg>_<Name>`: uppercase exported, lowercase internal)
- Portable POSIX shell entrypoints (`scripts/build.sh`, `scripts/test.sh`) compatible with Alpine Linux / musl libc and MSYS2 on Windows

## Directory Layout

```text
lzvoxd-frontend/
├── cmd/
│   ├── App.tsx                 # Root app shell
│   ├── index.css               # Tailwind CSS v4 & ambient backdrop styles
│   └── main.tsx                # Entrypoint
├── i18n/                       # Locale JSON files (en, zh-CN, zh-TW, ja-JP)
├── internal/
│   ├── assets/                 # Generated WebP icon atlases & backdrop image
│   ├── auth/                   # Authentication service (mock success for now)
│   ├── config/                 # Runtime config.json loader
│   ├── i18n/                   # Dynamic i18n loader
│   ├── icon/                   # icon_Sprite component & atlas manifests
│   └── login/                  # login_Page component
├── pkg/
│   └── liquid-glass/           # Liquid Glass UI components (vendored; submodules also belong in pkg/)
├── scripts/
│   ├── build-icons.mjs         # Extracts SVGs from local zip → WebP atlases
│   ├── build.sh                # POSIX build entrypoint
│   └── test.sh                 # POSIX test/typecheck entrypoint
├── config.json                 # Runtime configuration (apiUrl, siteName)
└── AGENTS.md                   # Binding engineering rules
```

## Configuration

Edit `config.json` at the repository root (served as `/config.json` in dev and copied to `dist/config.json` on build):

```json
{
  "apiUrl": "http://localhost:8080/api",
  "siteName": "lzvoxd"
}
```

| Field      | Description                                   |
| ---------- | --------------------------------------------- |
| `apiUrl`   | Backend API base URL used by service modules. |
| `siteName` | Display name shown on the UI and page title.  |

## Icon Sprite Atlas & Licensing

> **Important:** `fontawesome-7.3.1-chihiro.zip` is **NOT** committed to Git for licensing reasons. Delete or keep it locally as needed after generating atlases.

When regenerating icon atlases locally, place `fontawesome-7.3.1-chihiro.zip` in the repository root and run:

```bash
pnpm run icons
```

`scripts/build-icons.mjs` reads only the required SVGs directly from the zip (without extracting the full archive) and produces:

- One transparent WebP atlas per icon pack/style (each **≤ 512×512 px**), e.g.:
  - `internal/assets/icons-solid.webp`
  - `internal/assets/icons-regular.webp`
- Generated coordinate manifest: `internal/icon/icon_manifest.ts`

Components render icons via `icon_Sprite`, which clips and masks the requested glyph region from its corresponding atlas using `currentColor`.

## Development

```bash
# Install dependencies
pnpm install

# Regenerate WebP icon atlases (requires local fontawesome-7.3.1-chihiro.zip)
pnpm run icons

# Start dev server
pnpm run dev

# Build & verify
./scripts/build.sh
./scripts/test.sh
```

On Windows, run `.sh` scripts via **MSYS2** or **Git Bash**.

## License

See [LICENSE](./LICENSE). Third-party icon archives are excluded from this repository.
