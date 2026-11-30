# Portfolio redesign implementation plan

**Goal** — Ship the approved poster homepage and carry its visual language through public readers, discovery and private progress. Implement shared behavior once.

**Architecture** — Static Astro pages render usable HTML. Homepage scroll assembly enhances named DOM elements. Existing Notes exports, verified trace packages and the owner-only Worker keep their current responsibilities.

**Execution** — Use Superpowers subagent-driven development for scoped implementation and independent review. The main agent owns Git and remote writes. Read the [design spec](../specs/2026-11-28-portfolio-redesign.md) and its checked-in visual references before starting. PR #31 at `df0ae61` is an earlier implementation baseline. Its neural-layer cover and homepage CTA need replacement.

## Constraints and sequence

Use the repo-pinned Node 24.18.1, Astro, TypeScript, existing CSS and Playwright. Preserve the free-tier deployment, all legacy routes and fragments, asset integrity and owner privacy. Keep the profile README byte-identical and all nine parked Notes files untouched. Cap every non-test text file at 500 physical lines, including generated release text and tracked fixtures/locks, with the existing archive baseline policy.

Complete 1 before 2–5. Task 3 consumes 2. Tasks 4 and 5 may run in separate scopes after 1. Task 6 starts from the reviewed discovery and Notes contracts. Task 7 can follow the shell independently. Certify all lanes together in 8. Serialize Portfolio browser gates on 4389/4390 and Notes gates on 4328.

For each milestone, add the named behavioral checks first and observe the failure, implement the smallest change, run the affected checks and review the frozen diff. Commit reviewed milestones and open scoped PRs. Use the full gate on each finished PR candidate. Run commands below from `site/`.

### 1. Shared shell and editorial vocabulary

- [x] Inventory destinations in `src/components/PortfolioNav.astro`, `src/layouts/SiteLayout.astro` and `src/content/editorial.ts`. Keep link data in the existing content layer; separate destinations from header/footer ordering.
- [x] Extend `src/styles/tokens.css` with the condensed display stack, outline, rule and arrow treatments. Apply one underline selector to shared navigation and footer links. Preserve existing mobile menu, skip link and focus indicators.
- [x] Extend `src/components/EditorialPage.astro` and `EditorialList.astro` for the common heading and list layout. Exercise long names and sparse states. Verify header/footer destinations, hover/focus, no-JS and 320px navigation in `tests/portfolio.spec.ts`.

### 2. Real, responsive homepage and project rail

- [x] In `src/pages/index.astro` compose the poster from the existing approved profile and project catalog. Retain hero/about/portfolio/resume/contact anchors. Replace the old CTA and artwork with the spec's destinations, GIF and still. Generate the still from the exact checked-in asset; record bytes and intrinsic dimensions.
- [x] Add `src/components/ProjectEntry.astro` taking the existing Project record, used by `src/pages/projects/index.astro` and a new `ProjectRail.astro`. Pass published entries from the caller. Keep cover choice independent of order; if its approved record is missing, omit that feature.
- [x] Build the rail from one semantic list with presentation-only copies for the seamless loop. Pause at the current offset on hover or focus; test exit/resume, touch access, long names and zero/one/many projects. Verify no duplicate tab stops. Check arrow size against the reference at desktop and mobile.
- [x] Verify the final poster as static HTML with JS disabled. Confirm the résumé link and every real project route. Measure image transfer and LCP before adding animation.

### 3. One scroll timeline, shared type and cursor effects

- [x] Add a homepage-only `src/client/home/assembly.ts` initializer. Supply DOM targets, stable full labels and progress intervals from one homepage timeline. Expose a pure progress-to-character-count calculation to mirrored tests. Advance all targets with one scroll/resize scheduler.
- [x] Render the same character-reveal effect for every named label. Measure the caret from actual text layout after wrapping. Keep a stable accessible name and decorative cursor; preserve anchor behavior throughout. Surface the completed DOM on missing visual API support.
- [x] Animate placement of one image element. Derive its handles, angle and cursor from the same transform. Pause GIF independently. Start carousel movement only after its authored rows are complete; replay resets it to its initial placement.
- [x] In browser tests sample intermediate scroll positions and assert partial text plus visible agent at the top links, cover, project entries, CTA and bottom links. Assert the settled layout, reverse, skip, replay, keyboard focus midway, resize and reduced-motion toggles. Verify the GIF changes frame while scroll is stationary and stays still when paused. Capture intermediate and final screenshots.

### 4. Editorial, archive and search pages

- [x] Apply the common editorial composition to projects, project details, résumé, Music/releases, Blog, Movies and Interesting Stuff. Retain real descriptions, PDF downloads, credits, consent-based playback and honest empty states. Test through published and fixture routes in `tests/portfolio.spec.ts`.
- [x] Update `src/components/notes/` and `src/styles/{library,folders,reader,pdf}.css` at their existing ownership boundaries. Preserve breadcrumb scopes, tree navigation, heading fragments, PDF preview/download and keyboard interaction.
- [x] Use the pinned combined snapshot with `tests/notes-reader.spec.ts`. Exercise library root, folders, sections, topics, collections/groups, paths, resource and note readers, search hits and no hits. Inspect a wide table, long code line and mobile PDF. Test legacy redirects with JavaScript disabled and a genuine 404.

### 5. Interview and discovery

- [x] Update `src/pages/interview/index.astro`, `PracticeIndex.astro`, `PracticePath.astro` and `PracticePathNode.astro` to use the shared typography and ruled lists. Show a real published entry point for each represented pattern. Preserve existing filter/state logic in `src/client/practice/discovery.ts`.
- [x] Check links for the eight published IDs, planned nodes, empty filters and return navigation in `tests/practice-discovery.spec.ts`. Confirm the complete 2,000-target graph remains navigable without generating unpublished lesson readers.

### 6. Execution-backed lesson workspace

- [x] In a clean Notes checkout inventory the eight pilots' approaches, source revisions, trace frames and transcript anchors. Bind each learner-facing solver line mapping to the exact source and trace digests. Test all 14 packages. Add the compatible export/import change before consuming new fields. Use fixtures for missing, old and mismatched revisions.
- [x] In `src/components/practice/LessonReader.astro` render concrete input, approach and static walkthrough before the full source disclosure. Preserve links to instrumented source lines and open the relevant disclosure for a fragment target. A missing mapping uses the verified transcript and original line association.
- [x] Extend `TracePlayer.astro` and `src/client/practice/{renderers,player,playback}.ts` with one selected frame driving the explanation, solver highlight and diagram. Start with Two Sum lookup, insert and return. Then use the same controls with a stack, sliding window, grid, bounded tree, graph frontier, recency list and SQL rows.
- [x] Exercise all 51 pilot transcripts, reversible stepping, manual playback, reduced motion, keyboard, touch, corrupt package, stalled fetch and retry. Use `tests/client/practice/player.spec.ts`. Inspect mobile visibility of the active line and controls and no-JS reading across all eight readers.

### 7. Private progress and error surfaces

- [x] Style `src/components/practice/OwnerProgress.astro` and dashboard output in `workers/progress/index.ts` using the shell's shared tokens. Keep Worker responses server-rendered and owner-only. Preserve export, sign-out and failure/retry feedback. Use representative local data; never embed private progress in static HTML or search.
- [x] Check anonymous denial, expired session, failed-save recovery and cross-device save/clear with Worker tests and the progress browser suite. Recheck human-facing error pages and links back to a valid index.

### 8. Combined certification and release

- [x] Run `npm run verify` and the established combined workflow with the same verified Notes input as the comparison build. Check the complete route/fragment inventory, 299 approved archive assets, eight readers, 14 packages and private endpoint isolation. Record any intentional baseline change separately.
- [x] Compare home screenshots at 320px, tablet and desktop, including intermediate assembly and completed layout; inspect representative inner pages with long content at 200% text zoom. Measure throttled mobile LCP using the existing certification procedure. Resolve regressions before release.
- [ ] Review staged changes and exact artifact receipt. Use the existing authorized release path, check public marker, redirects, search, PDF, media, playback and a physical phone. Record the known-good rollback target. Distinguish reviewed, merged and hosted evidence.

## Review focus

| Failure mode | Owning test stage |
|---|---|
| Two navigation copies drift or a wrapped name loses its cursor | 1, 3 |
| Rail advances while text is assembling, stops at the wrap, or traps keyboard focus | 2, 3 |
| Browser restores a midway scroll offset or reduced motion changes during playback | 3 |
| A redesigned archive page loses a fragment or shows a stale solver-line mapping | 4, 6 |
| Owner-only controls leak into public markup or an expired session looks saved | 7, 8 |

## Verification and rollout

The independently reviewed Portfolio implementation at `d0409ef1353710b2c79bc425fd0a4579b2aba91a` passed 6 Node tests, 627 Vitest cases, 41 standalone Chromium cases and 56 paired Chromium cases. The compatible eight-lesson build without study fields passed the three dedicated lesson workspace checks. The enriched build preserved 9,038 canonical routes, every previous HTML fragment, 299 archive assets, and all 14 Worker trace packages. Five throttled mobile homepage runs measured a median LCP of 1,136 ms.

Ship the Portfolio importer and UI first. Confirm the hosted release with the current Notes snapshot before merging the optional study-field producer in Notes. Let the authenticated Notes notification build the enriched release, then check the live release marker, representative redirects, search, PDF, Music playback, the eight pilot readers, owner progress and a physical phone. The pre-redesign public marker identifies Portfolio `5478641546b9335e9da9b79fa3ce55830d9aa9af` and Notes `6f02f46e13e684405793d104be042b5bd81f98e8`, published by Portfolio run `46204849935`. Verify the current known-good record before any rollout.

The separately deployed owner progress Worker needs its own authorized release for the dashboard styling. Reuse the existing Workers Free deployment, D1 binding, routes and GitHub sign-in configuration. Record its prior version, then verify anonymous denial, signed-in dashboard, export, sign-out and save/clear after deploying.
