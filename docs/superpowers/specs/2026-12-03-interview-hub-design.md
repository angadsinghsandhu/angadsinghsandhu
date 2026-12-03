# Interview hub redesign

Written December 3, 2026. Angad approved this design and both launch decisions. See the [implementation plan](../plans/2026-12-03-interview-hub.md).

## What visitors can do

Interview is the front door to three activities. A visitor can practice an algorithm, rehearse an interview question aloud, or choose a sequence of material for a particular role. Give each activity equal prominence on the landing page. Each deeper page can then prioritize its own task.

## Visual references and decisions

The PNGs below are original composition studies, stored with this spec for offline review. The written refinements and the shipped homepage typography, colors, navbar and footer take precedence over details generated in the artwork.

### Interview landing page

![Three editorial columns for LeetCode, Questions and Roadmaps](assets/interview-hub/interview-hub.png)

Use the third concept for /interview/. Align the INTERVIEW masthead and three columns to the homepage gutters. Use condensed display type for headings, monospace for supporting copy, warm white on ink, hairline dividers and coral halftone illustrations. The landing page is a directory. Keep the complete graph and the full problem catalog one click deeper.

- **LeetCode** shows a branching topic illustration, one real published topic and links to Patterns and Tree.
- **Questions** gives its illustration space to an actual prompt in large sentence-case type, e.g. “An API gets slower as traffic grows. What do you check first?” Link directly to that question and provide a route to browse the collection.
- **Roadmaps** shows a branching route illustration and distinct entries for Applied Science, software development engineer (SDE), and forward deployed engineer (FDE). Spell roles out on their detail pages.

On phones use the shared AS + Menu header, then three compact stacked rows in the same order. Each has its heading, one useful preview, a direct link, and room for a small illustration on the right. Keep the Questions prompt legible at narrow widths. Text wraps before artwork consumes the tap area. At intermediate widths switch layouts when the content needs it.

### LeetCode practice

![LeetCode study-set selector with Patterns and Tree views](assets/interview-hub/leetcode-tree.png)

Use the first concept for the existing /practice/leetcode/ destination. The dominant surface is the selected study set. Patterns groups matching published lessons by technique. Tree provides a suggested topic order with selectable nodes that expose matching lesson links. The screenshot’s edges are illustrative. Derive dependency edges from reviewed study data, validate endpoints and cycles, and distinguish suggested sequence from a strict prerequisite. Use the same lesson IDs and set selection in both views.

Approved first-release rule: default to all published lessons. NeetCode 150 and 250 are intended set choices. Expose each named set when a reviewed, attributed membership list is available. Keep membership separate from local lesson availability. Give counts for available lessons and link only to published local readers. Do not infer membership from lesson titles or reconstruct a third-party curriculum from these PNGs.

Preserve existing search, topic, difficulty and company filters, private progress, published reader links, study paths, and useful query parameters. A view switch retains compatible filters and set selection. Browser back and shared URLs restore the chosen view. On small screens the tree may become a nested topic list showing the same relationships. Render working lesson links and a pattern list in the initial HTML.

### Questions and role roadmaps

![Role selection and an ordered roadmap above relevant practice and sample questions](assets/interview-hub/role-roadmap.png)

Use the second concept for role detail. Place one role switcher above the sequence. Omit the repeated switcher at the bottom of the image. Present ordered stages horizontally where they fit and vertically on phones. Each stage names a learning outcome and points to relevant notes, published lessons, or sample questions. Preserve the existing Applied Scientist preparation path and its canonical note links. Author and review the SDE and FDE sequences before exposing their entry points. The picture illustrates an SDE sequence, not approved curriculum.

Proposed new destinations are /interview/questions/ and /interview/roadmaps/. Give individual questions and roles stable slugs or fragments and link straight to them from the hub. Questions are distinct from numbered LeetCode lessons. Each sample includes an original prompt, role or topic, and a short set of discussion points or follow-ups. Show the prompt first. Make discussion points available by keyboard and without JavaScript. For the slow-API prompt, start by asking what changed and how to isolate the slow component. Use real published material in previews. In an empty snapshot, preserve access to existing archive or Notes fallbacks.

## Approaches considered

A tree-first landing page gives frequent algorithm learners immediate access, but makes questions and roadmaps peripheral. A role-first landing page works well for someone preparing for a specific role, but adds a choice before a visitor can browse a question. The approved three-entrance design serves all three intents directly. Keep the distinctive tree and role-first compositions at their respective destinations.

## Implementation boundaries and acceptance

Use the existing static Astro site and prepared catalog. At the inspected Scope navbar revision (1a764b3), the Interview page derives patterns and matching paths from prepared data. PracticeIndex owns the existing discovery controls. Extend these entry points and reuse the canonical readers, existing path content and shared navigation. Keep editorial data separate from imported snapshots. This design calls for public browsing only and requires no new account, service, paid resource or private progress schema.

- Validate the desktop composition and actual mobile layout at 320, 390, 768 and 1440 CSS pixels. Record screenshots of the hub, tree and role flow. Verify long prompts and role names, text zoom, tap targets, keyboard focus, reduced motion and no horizontal page overflow.
- Test the complete journeys from hub to problem, question and roadmap step. Confirm unavailable lessons have no reader link. Verify set/view persistence, empty results, back navigation and the static fallback.
- Preserve legacy routes and fragments including the existing interview-patterns fragment with a useful destination. Check combined and shell-only builds, profile README fingerprint and the 500-physical-line limit on non-test text files.
- Use the current deployed branch as implementation baseline. Exact breakpoints, static illustration technique, and module boundaries are builder decisions. Artwork is design evidence, not a runtime asset or production source of lesson data.

## Approved launch decisions

1. Tree always has an entry point. Use existing reviewed topic-to-lesson membership for a two-level topic → lesson tree at launch. In this mode a connector means “contains.” Add topic-to-topic study-order edges only when independently reviewed sequences exist, and label that relationship explicitly. An empty catalog shows the existing empty state.
2. Treat all three role pages and at least one original question with discussion points for each role as acceptance criteria for the complete overhaul. The implementation agent drafts missing material, a reviewer checks that resource links support each stated outcome, and Angad approves new curriculum before publication. Development previews can show incomplete sections. Keep the current public experience until the complete hub is ready.
