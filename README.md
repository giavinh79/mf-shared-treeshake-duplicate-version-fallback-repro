# Rspack MF Shared Tree-Shaking Duplicate Version Repro

Minimal Rspack + `@module-federation/enhanced` reproduction for a shared dependency tree-shaking issue with duplicate package versions.

## Issue

Duplicate versions of a shared package can produce a runtime request for a version that does not exist in the generated fallback artifacts. This repo uses a small React host app whose lazy component imports root `nanoid@5.1.6`, while the remote imports a nested internal package that depends on `nanoid@3.3.11`.

The shared config marks `nanoid` as shared with `runtime-infer` tree shaking, but does not set `version` or `requiredVersion`.

## Verify

```sh
pnpm install
pnpm verify
```

This builds the remote and host, checks the generated artifacts, then starts local HTTP servers and verifies the runtime failure in Playwright.

The artifact check verifies this mismatch:

```text
mf-manifest.json shared nanoid version: 3.3.11
emitted fallback artifact: independent-packages/nanoid/5.1.6/share-entry.js
```

The runtime then requests a `3.3.11` fallback, but only a `5.1.6` fallback exists:

```text
No fallback item found for shareKey: nanoid and version: 3.3.11
```

## Manual Browser Repro

```sh
pnpm repro:nanoid
```

This builds the static assets, starts static servers for the remote and host, then opens the host:

```text
http://127.0.0.1:51874
```

Expected browser behavior:

```text
Failed to get remoteEntry exports
```

The browser console shows the underlying error:

```text
No fallback item found for shareKey: nanoid and version: 3.3.11
```

This repo installs and uses two `nanoid` versions:

- host app: lazy-loads `src/HostNanoidCard.jsx`, which imports root `nanoid@5.1.6`
- remote app: imports `legacy-package-nanoid-v3`, which depends on `nanoid@3.3.11`

That mirrors the real-world shape: the application can legitimately depend on and use the current top-level package version, while some dependency still imports an older nested copy.

Observed output:

- `dist/mf-manifest.json` reports shared `nanoid` as `version: "3.3.11"` with `requiredVersion: "3.3.11"`
- the fallback artifact is emitted at `dist/independent-packages/nanoid/5.1.6/share-entry.js`

The runtime asks for a `3.3.11` fallback, but only a `5.1.6` fallback exists.

## Expected Behavior

1. Manifest shared metadata and fallback artifact generation resolve the same package version.
2. Generated fallback bundles are loadable by the runtime.

## Versions

- `@module-federation/enhanced@2.4.0`
- `@rspack/core@2.0.3`
- `@rspack/cli@2.0.3`
