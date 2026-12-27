# AGENTS.md

> **STATUS: FROZEN — DO NOT MODIFY.**
> This document defines the binding engineering rules for `lzvoxd-frontend`. It is frozen once finalized and must not be edited without explicit project-owner authorization to unfreeze it. Directory layouts, module maps, and other non-normative descriptions belong in `docs/` and `README*.md`, never in this file.

## 1. Workflow & Pre-Flight Rules

### 1.1 Karpathy Guidelines
Before writing or modifying any code, read `.skills/karpathy-guidelines/SKILL.md` if present. If unavailable, apply its four fallback principles:
1. **Think before coding**: state assumptions and success criteria explicitly; ask when uncertain.
2. **Simplicity first**: write the minimum code required; reject speculative abstractions.
3. **Surgical changes**: every changed line must trace directly to the user request; never refactor unrelated code.
4. **Goal-driven execution**: define verifiable checks and iterate until they pass.

### 1.2 Preview & Confirmation
Before modifying or creating code files, present a concise text summary covering affected files, modules/functions, and intent, and wait for explicit user confirmation.

### 1.3 Version Control & Isolation
- Work on a dedicated branch using standard intent prefixes: `feat/<name>` for new features, `fix/<name>` for bug fixes (and `docs/`, `refactor/`, `test/`, `chore/` as appropriate); never commit directly to `main`/`master`.
- Never use tool or agent prefixes such as `codex/`, `claude/`, or similar in branch names.
- Commit in small, logical steps with messages stating **what changed + verification evidence**.
- **Never commit licensed icon archives** (such as `fontawesome-*.zip`) or raw extracted third-party SVG source trees. Only generated WebP sprite atlases and their coordinate manifests may be committed.

### 1.4 Minimal Change & Self-Investigation
- Prefer reading callers, specs, or `git blame` before asking clarifying questions.
- When encountering unexplained magic constants, verify intent before changing or extracting them.
- For deep requirements alignment, read `.skills/grill-me/SKILL.md` when available.

### 1.5 Architecture Decision Records
- Record architectural and policy decisions in `DECISIONS.md` at the repository root using reverse chronological order (newest first).
- Format each entry as an atomic `DEC` record:
  - Heading: `## <Descriptive Title>`
  - Metadata line: `*DEC NN — YYYY-MM-DD* <a id="decNN"></a>` (two-digit sequential numbering; three digits only if hundreds are expected)
  - Optional links when superseding or refining: `**Supersedes:** [DEC XX](#decXX)` / `**Refined by:** [DEC YY](#decYY)`
  - Sections: `### Context`, `### Options Considered`, `### Decision`, and optional `### Implications` and `### Follow-up and Evolution (YYYY-MM-DD)`.
- Do not maintain a manual Table of Contents; keep shipped decisions frozen and append dated follow-up notes instead of rewriting history.
- Do not create `DEC` entries for day-to-day tweaks or experiments (those belong in commits or pull requests).
- Append immediately after completing a qualifying decision.

## 2. Architecture & Design Principles

### 2.1 Low Coupling, High Cohesion
- Each package under `internal/<pkg>/` owns a single cohesive responsibility and exposes only its minimal public interface.
- Application entrypoints live under `cmd/`; build, icon-generation, and verification scripts live under `scripts/`.
- Keep internal implementation isolated inside non-exported boundaries; cross-package imports must go through public entry points only.
- Pass dependencies explicitly through parameters or React props/context; avoid hidden global mutable state.
- Reject deep inheritance hierarchies; prefer React function components, composition, and small pure functions.

### 2.2 Explicit Over Implicit
- Use ESM (`"type": "module"`) with TypeScript (or explicit ESM imports) and the `@/` path alias mapped to the repository root (`.`). There is no `src/` directory.
- Runtime deployment settings (`apiUrl`, `siteName`, etc.) must be loaded explicitly from `/config.json` rather than hardcoded into application logic.
- Check and handle every fallible operation (network, `config.json` loading, JSON parsing, WebGL2 capability fallback, async UI actions). Never swallow errors silently.
- Ensure every `useEffect` / subscription / timer / animation frame cleans up acquired resources on unmount.

### 2.3 UI Library & Icon Atlas Rules
- Use **Liquid Glass UI** (`https://liquidglass.onemorethink.dev/llms.txt`) as the primary React component library (requires React 19, Tailwind CSS v4, and `@/` alias). Preserve its accessible CSS / reduced-motion fallback when WebGL2 is unavailable.
- Render icons exclusively via the generated **WebP sprite atlas** (`icon_Sprite`) using CSS clipping/masking from a single sheet per icon pack/style.
- Every WebP atlas must use a **transparent background** and must not exceed **512×512 px**; split icons into separate atlases by style or icon pack (e.g., `solid`, `regular`).

### 2.4 Parallelism Where Independent
- Execute independent async requests and build-time asset generation concurrently (e.g., `Promise.all`).
- Serialize only operations with true ordering or state-transition dependencies.

### 2.5 Alpine Linux & musl libc Compatibility
- **Target environment**: Build tooling, dev containers, and static serving on Alpine Linux with **musl libc** must remain compatible with zero-warning output.
- Keep browser runtime dependencies pure JavaScript/Web standards with zero native addons.
- Avoid glibc-only binaries, symbols, or assumptions in build scripts; prefer portable Node.js scripts and POSIX shell.
- On Windows, build and test scripts run through **MSYS2** (or Git Bash); on Linux/macOS and other Unix-like systems, scripts run directly in a POSIX shell.

## 3. Naming & Symbol Isolation

### 3.1 Package & Function Naming (`pkg_Func`)
- Package names must be **lowercase** (single word preferred) under `internal/<pkg>/`.
- Every function, helper, and React component follows the **`<pkg>_<Name>`** naming pattern (e.g., `config_Load`, `auth_Login`, `login_Page`, `icon_Sprite`).
- Visibility mirrors Go conventions:
  - **Exported** functions, components, and helpers start with an **uppercase** letter after the underscore: `config_Load`, `auth_Login`, `login_Page`, `icon_Sprite`.
  - **Internal** (unexported) functions and helpers start with a **lowercase** letter after the underscore: `config_parsePayload`, `icon_computeStyle`, `login_validateForm`.
- Constants, types, and configuration keys must carry an explicit module prefix when exported to prevent collisions across packages (e.g., `ConfigData`, `AuthLoginRequest`, `ICON_ATLAS_MAX_SIZE`).

### 3.2 Namespace Safety
- Do not shadow browser/Node.js globals or built-in module names.
- Never export bare generic names (`init`, `run`, `parse`, `handle`, `Button`, `Card`) from internal packages under `internal/`. Third-party or reusable packages under `pkg/` (vendored or added via git submodule) keep their upstream names.

## 4. Logging & User Feedback Separation

- **Developer/operations logs** (`console.info`/`console.warn`/`console.error`, `stdout`/`stderr`) must be written in **English** to prevent encoding issues and simplify search.
- Mandatory log prefixes (always followed by a single space):
  - `"[INFO] "` for informational logs
  - `"[WARN] "` for warnings
  - `"[ERROR] "` for errors
- **User-facing text** (UI labels, form validation messages, tooltips, localization strings) must be separated from operational logs and written in the user's language.

## 5. Build, Test & Verification

- Build entrypoint: `scripts/build.sh` (POSIX shell; run via MSYS2/Git Bash on Windows).
- Test entrypoint: `scripts/test.sh` (POSIX shell; run via MSYS2/Git Bash on Windows).
- Verify zero TypeScript/syntax errors, passing tests, and successful production build before declaring work complete.
- Provide a concise verification checklist (tests passed, build status, diff scope) after changes.
- Stop and ask before making unrelated changes to silence pre-existing warnings.

## 6. Code Comments & Documentation

- Write clear, concise comments explaining intent, parameters, return values, and error behavior—never restate obvious code.
- Public exported functions and components must carry doc comments describing purpose, parameters, and return semantics.
- Document musl-specific workarounds explicitly with `[musl-compat]`.
- Keep all directory layouts, architecture diagrams, setup instructions, and protocol notes in `docs/` and `README*.md`, never in `AGENTS.md`.
