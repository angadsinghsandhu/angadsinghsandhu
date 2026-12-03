# Portfolio redesign · approved visual direction

Angad approved the animated poster and navigable inner-page preview on November 28, 2026. This document replaces the earlier wireframe and neural-layer cover directions in PR #31. The existing Portfolio + Notes release contracts still apply.

[Finished desktop composition](assets/portfolio-redesign/home.webp) · [Original animated artwork](../../../site/src/assets/pulse.gif)

## Layout and content

The homepage is an asymmetric poster. A tall, condensed ANGAD in warm ink and a red outline SANDHU span the width. The name overlaps the upper edge of the centered animated dot matrix. Center the profile and **More about me** vertically on the left, with the featured cover in the middle and the **Projects** rail on the right. Let the desktop spread grow to fill the viewport above the footer. The cover links to Dagnam.AI with a coral diagonal arrow about 0.58 em square, stroke about 0.078 em, and a 0.17 em gap. Use matching shaft and head weights. Grow the arrow up and right on hover and keyboard focus when motion is allowed. Preserve the direct résumé destination at `/resume/`.

Top links lead to Projects, Interview, Notes and Music. The footer holds public profile links with their service icons. Hover draws an underline from the leading edge; keyboard focus gets the same affordance and a visible outline. Keep secondary navigation and public profile links available. On narrow screens reflow actual content: name, cover, introduction, project list and directory. Keep navigation and controls usable at 320px. The desktop canvas in the preview is a composition reference; production uses real headings, links and media.

Retain the live obsidian, graphite, rule, ink, muted, brand and accent tokens. Establish one condensed display stack with a tested fallback, Geist body and Plex Mono labels. Keep condensed capitals out of long-form prose and source code. Apply outlined type selectively to short titles; allow long titles to wrap. Use the provided GIF as conceptual artwork. The reference asset SHA-256 is `4d69ca9735871b18ed740e373cc1656011c77e7189700fe947cfdb7abaac379f`.

## Automatic assembly

Show the loading artwork and italic *Building the future...* while the homepage fonts and artwork load, with a bounded fallback. Reveal a blank canvas, then run the swarm once on a shared 8.5-second timeline. Ordinary page scrolling is independent of playback. A layout agent draws rules; type agents follow the last visible character; an image agent grips a corner of the moving media, drags it at a slight angle, then aligns and releases it. Cursor labels and selection handles disappear when their action ends. Play the GIF once placed when it loaded successfully. Keep the still if motion is reduced or the animation asset fails. Reserve element dimensions throughout assembly.

| Progress in the approved study | Visible action |
|---|---|
| 0–40% | Draw guides and type the monogram, individual top navigation labels and both halves of the masthead. |
| 17–55% | Bring the GIF into the center, resize, straighten and release. Profile text begins while the image is moving. |
| 40–90% | Type the Projects heading, each project name and description. Type Dagnam.AI around 52–64%, then reveal its arrow. Type More about me around 69–77%. |
| 81–100% | Select and double-click each footer icon, then type its label. Start the vertical project loop only when its contents are complete. |

Type actual characters, with a bottom-right cursor that follows line wrapping. Selection rectangles grow diagonally from the top left. Keep accessible names stable and decorative cursors out of announcements. Focus reveals the corresponding usable label. The keyboard skip link, reduced motion and direct fragment links present the completed page. Short and narrow layouts retain ordinary scrolling.

Loop compact project rows vertically at a constant pace with a seamless wrap. Add temporary noninteractive rows only to the desktop carousel. Hover anywhere over the rail freezes its current position; leaving resumes there. Keyboard focus also pauses. On touch provide an accessible pause/resume control or a manually browsable list. Zero entries show the existing empty state and one entry stays still. Duplicate copies used for looping have no accessible or keyboard stops. Reduced motion presents the finished layout, still artwork and static project list. Without JavaScript all navigation, project content and lesson transcripts remain usable. Load the still before motion assets and reserve the image aspect ratio. No new paid services.

## Reuse contracts

| Owner | Consumers and boundary |
|---|---|
| `SiteLayout.astro`, `PortfolioNav.astro`, `styles/tokens.css` | Own global shell, typography, colors, focus, underlines and arrow styling. Resolve link destinations once; header and footer choose their ordered subsets. Preserve per-page titles, canonical links and skip target. |
| `EditorialPage.astro`, `EditorialList.astro` | Own editorial headings, parent links and lists for projects, résumé, music and secondary indexes. Reuse a title style for archive/practice headings while retaining their IDs and semantics. |
| Project entry and project rail | Read existing `publishedProjects`. Share one project entry presentation between the project index and carousel; the rail owns looping, the index owns ordinary list flow. The featured cover selects Dagnam.AI by stable slug. |
| Homepage assembly | One island of framework-free client behavior on the homepage. Register named DOM targets and timeline windows. One text-reveal routine serves nav labels, cover, CTA, project entries and footer. One decorative cursor renderer serves all agents. Other pages load the shell styles without the assembly script or GIF. |
| Notes components | Keep Breadcrumbs, FolderContents, OrganizationCards, TableOfContents, Search and PdfViewer as owners of their existing interactions. Style their reusable templates once for every generated route. |
| Practice components | PracticeIndex/PracticePath own discovery, LessonReader owns the static lesson, TracePlayer and its existing playback controller own the step. Algorithm-specific renderers consume the same verified frame and selection. |
| Progress Worker | The owner-only dashboard renders in a separate runtime. Share build-time CSS tokens/styles with Astro where the bundler permits. Keep session/authentication and database logic in the Worker. |

## Page families
| Surface | Composition and primary action |
|---|---|
| Home | Full-width name above an asymmetric three-column spread with an introduction, illustrated project cover and project index. Use the supplied dot-matrix cover, linked title and looping Projects rail. Reflow the composition for mobile. |
| Projects and details | Index approved work by name and purpose. Detail begins with what the project does, then real artifact, approach and source links where available. |
| Résumé | Scan experience by role and date. Keep the accessible web version and downloadable PDF. |
| Music and release | Lead with the release, show tracks and credits when supplied, load external playback on request. |
| Blog, Movies, Interesting Stuff | Compact editorial lists with descriptive links; retain honest empty states. |
| Library, tree, sections, folders, topics, collections, groups and paths | Breadcrumb and current scope above a navigable index. Distinguish folders from documents with text. Preserve alternate browsing modes and deep links. |
| Notes, resources and PDFs | Comfortable prose measure, linked headings, wide tables with local overflow. Preserve document bytes, fragments, download and return paths. |
| Search | Search field first, results with title, context and highlighted matching text; keyboard-operable results, clear empty state. |
| Interview, problem directory and study paths | Lead with available lessons and a path into each pattern. Show publication state separately from private study status. Link numeric readers only when published. |
| Lesson | Problem and concrete input first. Put the visual state, explanation, current solver line and controls together. Keep the complete solver, other approaches and static transcripts within reach. |
| Account and progress | Lead with the next useful study action, then saved lessons and export. Preserve signed-out, expired-session and failed-save behavior. |
| Legacy, missing and error routes | Maintain redirect and fragment behavior. Give human-facing errors a route back to the relevant index. |

## What a trace teaches
For Two Sum show the input with stable indices, one active element, the complement, and a value-to-index table. On a lookup frame expose the exact lookup line. Highlight insertion only after the trace records it. A return frame identifies both indices. For sliding windows show the boundaries, for stacks the top, for grids the dependency cells, for trees the current bounds, for BFS the frontier, for LRU the recency order and for SQL the joined rows.

Use verified execution frames as the source of truth. Supply a reviewed mapping from instrumented source locations to visible solver lines per approach; validate the mapping against its exact source revision and package. Keep raw source separately accessible. If a mapping is missing or mismatched, retain the verified transcript and original line link. Never invent intermediate execution steps.

Start paused. Previous, Next and Play/Pause share one cursor with the diagram, explanation and code. Preserve focus and announce manual steps succinctly. Reduced motion changes state immediately; the diagram remains understandable via labels and position. On phones place the current code line beside the explanation before the full listing. JavaScript-disabled readers get worked examples and linked transcripts.

## Acceptance
Check 320px, tablet and desktop widths, keyboard order, visible focus, reduced motion, no-JavaScript paths, touch targets and text zoom. Preserve source provenance, asset digests, routes and anchors, authenticated privacy, cached generation recovery, free-tier constraints, README identity and the 500-line non-test cap. Use the current combined release as the parity baseline. Recheck throttled homepage LCP with the established certification procedure. Production publication uses the existing reviewed release path.
