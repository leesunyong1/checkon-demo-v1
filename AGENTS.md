<!-- LOVABLE:BEGIN -->

> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

<!-- LOVABLE:END -->

## Project rules

- Prototype data lives in `src/lib/demo-data.ts` (reservations, conversations, menu) — single source so admin screens stay consistent until a backend exists.
- Shared chrome is `src/components/SiteHeader.tsx` / `SiteFooter.tsx` for customer routes; `src/routes/admin.tsx` is the admin layout. Keep `__root.tsx` chrome-free so customer and admin shells differ.
- Design tokens are defined only in `src/styles.css` (`:root` + `@theme inline`); components use semantic classes (`text-body`, `text-subtle`, `bg-brand`) and never hardcoded colors.
- The shared Button exposes plain and editorial variants for unframed controls; global typography and editorial input/section styles keep customer and admin screens visually consistent.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
