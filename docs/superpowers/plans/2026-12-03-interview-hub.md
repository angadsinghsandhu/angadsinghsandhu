# Interview Hub Implementation Plan

> **For agentic workers:** Use superpowers:subagent-driven-development to implement this plan task by task. Steps use checkbox syntax for tracking.

**Goal:** Ship a three-entrance Interview hub with published coding practice, original sample questions and three usable role roadmaps.

**Architecture:** Render public content in Astro at build time. Read available lessons and canonical Notes links from the prepared snapshot. Keep original editorial content in Portfolio and progressively enhance the existing practice filter. Reuse the shared Scope header, footer and homepage typography.

**Tech stack:** Astro, TypeScript, CSS, Vitest, Playwright, existing combined snapshot certification. Run site commands from `site/` with the Node version pinned in its package manifest.

**Spec:** [Approved design](../specs/2026-12-03-interview-hub-design.md). Compare implementation with the [hub](../specs/assets/interview-hub/interview-hub.png), [tree](../specs/assets/interview-hub/leetcode-tree.png) and [roadmap](../specs/assets/interview-hub/role-roadmap.png). The written spec governs refinements such as the real prompt in the middle column.

## Global constraints

- Start implementation from current protected Portfolio main. The handoff branch contains design documents and artwork. Compare source paths against main before editing and preserve unrelated changes.
- Keep the existing site live until the whole hub is ready. No new service, account, dependency or private progress schema is required.
- Preserve existing routes, fragments, compatible query parameters, shared navigation and the profile README blob `d029d6a19219b56676a8fc6057c6e5600e2d895c`.
- Maximum 500 physical lines per non-test text file, including generated text. Retain existing historical exemptions.
- All three roles and at least one original question with discussion points for each role are required. Design approval covers the layout. Angad reviews the actual new curriculum before publication.
- Use one integration feature branch. The main agent owns commits, PRs and the final integration gate. Assign each implementer a bounded file list; reviews never authorize Git or remote writes.

## Review focus

1. A multi-topic lesson appears in relevant groups but counts once among available lessons (tasks 1–2).
2. A shared search URL survives view changes, reload and Back, including company=unknown (task 2).
3. Missing snapshots, missing set evidence and unavailable targets yield truthful counts and working fallbacks (tasks 1, 3–5).
4. A long role name or question at phone width or zoom still leaves its control readable and reachable (task 6).
5. JavaScript disabled visitors can reach lessons, question discussion points and canonical roadmap resources (tasks 2–6).

## Order and verification

Complete 1 before 2. Tasks 3 and 4 can proceed alongside coding practice, with 4 consuming the question anchors from 3. Integrate the hub in 5, then certify the complete branch in 6. The role authoring and content review can start immediately.

All source and test paths below are relative to `site/`. For each task, run the named regression on the baseline and confirm the intended failure. After implementation, run it again, run applicable lint, type and boundary checks, then review and commit the scoped changes. Serialize browser gates that share preview ports.

### 1. Build the published lesson grouping

**Files:** Extend `src/lib/practice-discovery.ts` and `tests/practice-discovery.test.ts`. Current `practicePatternEntries` deliberately returns one representative per topic; preserve that contract for existing callers.

- [ ] Add tests for two lessons sharing a topic, one lesson with two topics, missing membership evidence, a set containing an unpublished ID, and an empty snapshot. Check stable ordering, distinct available counts and absence of unpublished reader links.
- [ ] Run `npx vitest run tests/practice-discovery.test.ts` and observe the missing grouping behavior.
- [ ] Add `groupPracticeLessons(problems: readonly PracticeResult[])` returning topic slug, display label and ordered lessons per group. Use canonical problem IDs, routes and existing topic labels. Keep any published lesson without topic metadata discoverable.
- [ ] Use all published lessons as the default set. Admit a named NeetCode set only with reviewed, attributed membership keyed by problem ID. Record the source and revision alongside any admitted set. If neither list qualifies, ship the default alone. Separate full membership from the intersection with available lessons.
- [ ] Re-run the unit file. Commit the data change with its tests.

### 2. Add Patterns and Tree to existing practice

**Files:** `src/components/practice/PracticeIndex.astro`, `src/client/practice/discovery.ts`, `src/styles/practice.css`, `tests/practice-discovery.spec.ts`. Extract `src/components/practice/PracticeTopicTree.astro` if needed for the line budget.

- [ ] Extend the existing staged-site browser fixture. Assert that switching from Patterns to Tree retains q, topic, difficulty, company and an eligible set, reload restores Tree, Back restores Patterns, and the status count matches distinct visible IDs. Exercise a set with zero locally available members. Check an unknown set falls back to all published lessons.
- [ ] Run `npx playwright test tests/practice-discovery.spec.ts`; confirm the view-switch assertion fails on baseline.
- [ ] Render a static topic → lesson outline with canonical links. At launch every connector means “contains.” On phones show nested lists. Future suggested-order edges require reviewed source data, valid endpoints and cycle checks before rendering.
- [ ] Extend the existing URL and popstate handling using `view=tree|patterns` and optional `set`. Preserve other parameters and anchors. Apply the existing filter semantics once for both views. Keep study-path and owner-progress entry points accessible.
- [ ] In the same browser fixture test a JavaScript-disabled session, empty results, numeric lookup, company=unknown and a filtered multi-topic lesson. Re-run the browser file and commit.

### 3. Publishable question bank

**Files:** Create `src/content/interview-questions.ts`, `src/pages/interview/questions/index.astro`, and `tests/content/interview-questions.test.ts`. Use `tests/interview-hub.spec.ts` for built-page journeys.

- [ ] Pin unique stable slugs, nonempty discussion points, and coverage of applied-science, sde and fde. Run `npx vitest run tests/content/interview-questions.test.ts` and confirm the missing content failure.
- [ ] Export `interviewQuestions` with slug, role, prompt and discussion points. Write at least one original prompt per role. Use the slow-API prompt as the hub preview and include what changed and how to isolate the component in its discussion.
- [ ] Render ordinary anchor targets at `/interview/questions/#<slug>`, with the prompt visible before native details/summary follow-ups. Verify with keyboard and JavaScript off. Capture the prompts and discussion points for editorial review.
- [ ] Re-run the content tests and the new question browser case; commit.

### 4. Make three role roadmaps usable

**Files:** Create `src/content/interview-roadmaps.ts`, `src/pages/interview/roadmaps/index.astro`, `src/pages/interview/roadmaps/[role].astro`, and `tests/content/interview-roadmaps.test.ts`. Extend the staged-site browser coverage.

- [ ] Test that the static role routes are applied-science, sde and fde; every stage has an outcome and supporting resource; and each role links to a real original question. Confirm the new unit test fails before authoring.
- [ ] Export `interviewRoadmaps` keyed by those role slugs. Draft SDE and forward deployed engineer sequences. Resolve Applied Science against the prepared organization data used by the current Interview page, retaining the source path and canonical note links.
- [ ] Use one role switcher and an ordered stage list. Link resources to verified notes, available lessons and published question anchors. Exercise missing archive data in the shell build and link to the existing Notes fallback; exercise the canonical path with a combined snapshot.
- [ ] Run `npx vitest run tests/content/interview-roadmaps.test.ts` and the role browser case. Have an independent reviewer check each resource against its stated outcome. Commit the reviewed candidate and present its actual curriculum to Angad before publication.

### 5. Assemble the Interview landing page

**Files:** `src/pages/interview/index.astro`, new `src/styles/interview.css`, and `tests/interview-hub.spec.ts`. Reuse the shipped wide layout, fonts, header and footer.

- [ ] Test the three headings in order, both practice destinations, the direct question anchor and collection link, the three role links, and the existing `#interview-patterns` fragment. Confirm the current page fails the new journey checks.
- [ ] Build a three-column masthead spread that collapses to three stacked rows. Use a real published topic as the LeetCode preview when available; leave the entry point usable when empty. Place the actual sample question where the mockup shows a large illustration. Keep decorative artwork local and out of the accessibility tree.
- [ ] Follow each journey through its destination. Confirm no duplicated nav, fake topic, empty roadmap, or dead lesson link. Run `npx playwright test tests/interview-hub.spec.ts` and commit.

### 6. Certify and hand off the complete feature

- [ ] Capture hub, tree and role screenshots at **320, 390, 768 and 1440 CSS pixels**. Compare gutters, hierarchy and line wraps to the linked references. Check long names, text zoom, focus visibility, touch targets, reduced motion and horizontal overflow.
- [ ] Verify the shell build with `npm run verify`. Repeat the combined release and browser steps from the current Portfolio PR workflow using the exact pinned snapshot and its separate receipt. Include `npm run verify:output -- --dir dist`. Record revisions and results.
- [ ] Check legacy fragments, new direct links, all three JavaScript-disabled journeys, public reader availability, unchanged owner progress, README blob and physical-line checks. Keep the three evidence PNGs in docs only.
- [ ] Open a single implementation PR with test evidence, screenshots and the editorial review. Record Angad’s approval of the new curriculum before merging for automatic publication. After authorized publication, smoke-test the hub, one lesson from Tree, a question fragment and all three role routes on the public host.
