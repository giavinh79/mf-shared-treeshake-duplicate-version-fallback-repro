# Rspack MF Shared Tree-Shaking Duplicate Version Reproduction

Very minimal Rspack v2.0.1 + `@module-federation/enhanced` reproduction for a shared dependency tree-shaking issue with duplicate package versions.

## Issue Covered

Duplicate versions of a shared package can produce a runtime request for a version that does not exist in the generated fallback artifacts. This repo uses a small React host app whose lazy component imports root `nanoid@5.1.6`, while the remote imports a nested internal package that depends on `nanoid@3.3.11`.

## Setup

```sh
pnpm install
```

## Repro: `nanoid` Version Desync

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

That mirrors the real-world shape: the application can legitimately depend on and use the current top-level package version, while some dependency still imports an older nested copy. The shared config marks `nanoid` as shared with `runtime-infer` tree-shaking, but does not set `version` or `requiredVersion`.

Observed output:

- `dist/mf-manifest.json` reports shared `nanoid` as `version: "3.3.11"` with `requiredVersion: "3.3.11"`
- the fallback artifact is emitted at `dist/independent-packages/nanoid/5.1.6/share-entry.js`

The runtime asks for a `3.3.11` fallback, but only a `5.1.6` fallback exists.

For a non-interactive check:

```sh
pnpm verify:nanoid
```

## Verify

To run the artifact and browser verifications:

```sh
pnpm verify
```

This runs `pnpm verify:nanoid`.

## Expected Behavior

1. Manifest shared metadata and fallback artifact generation resolve the same package version.
2. Generated fallback bundles are loadable by the runtime.
