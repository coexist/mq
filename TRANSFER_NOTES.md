# Work Network Transfer

This repository is packaged for handoff via git.

## Included state

- Branch: `codex/work-network-transfer-20260331`
- Based on: `main`
- Includes local uncommitted changes present during packaging

## Project summary

- Vite + TypeScript + Babylon.js application
- Main entry point: `src/app/App.ts`
- Start locally with:

```bash
npm install
npm run dev
```

## Recommended transfer options

### Option 1: Push branch to an intermediate remote

From this machine:

```bash
git push <remote> codex/work-network-transfer-20260331
```

From the work network:

```bash
git fetch <remote> codex/work-network-transfer-20260331
git checkout codex/work-network-transfer-20260331
```

### Option 2: Use the bundled git package

This repo can also be transferred with the generated bundle file:

`mq_visualiser_v3-work-transfer.bundle`

On the work machine:

```bash
git clone mq_visualiser_v3-work-transfer.bundle mq_visualiser_v3
cd mq_visualiser_v3
git checkout codex/work-network-transfer-20260331
```

If cloning from a bundle is not preferred:

```bash
git fetch /path/to/mq_visualiser_v3-work-transfer.bundle codex/work-network-transfer-20260331
git checkout codex/work-network-transfer-20260331
```

## Notes

- `node_modules` and `dist` are not tracked.
- If the work environment uses a different Node version, run `npm install` after checkout.
- The current README describes the project layout and basic run commands.
