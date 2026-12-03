import {
  assemblyAgent,
  clamp,
  placeAssemblyIcons,
  socialStart,
  socialWindow,
} from "./assembly-agent";
import { characterCount, posterInkBounds, prepareLabel } from "./text-assembly";

export const assemblyDurationMs = 8500;

export function intervals(lengths: number[], start: number, end: number) {
  const total = lengths.reduce((a, b) => a + b, 0);
  let offset = 0;
  return lengths.map((length) => {
    const left = start + ((end - start) * offset) / total;
    offset += length;
    return [left, start + ((end - start) * offset) / total] as const;
  });
}

export function initializeAssembly() {
  const body = document.body;
  const stage = document.querySelector<HTMLElement>(".assembly-stage");
  const rail = document.querySelector<HTMLElement>("[data-project-rail]");
  const media = document.querySelector<HTMLElement>("[data-cover-media]");
  const img = media?.querySelector("img");
  const intro = stage?.querySelector(".assembly-intro");
  const returning = document.documentElement.hasAttribute(
    "data-skip-home-assembly",
  );
  const missedOpening =
    !returning && intro && getComputedStyle(intro).visibility === "hidden";
  body.setAttribute("data-assembly-ready", "");
  if (
    !stage ||
    missedOpening ||
    !globalThis.Intl?.Segmenter ||
    !globalThis.matchMedia ||
    !document.createRange().getBoundingClientRect
  ) {
    body.setAttribute("data-assembly-complete", "");
    return;
  }
  const reduced = matchMedia(
    "(prefers-reduced-motion: reduce), (forced-colors: active)",
  );
  const desktop = matchMedia(
    "(min-width: 841px) and (hover: hover) and (pointer: fine)",
  );
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  const layer = document.createElement("div");
  layer.className = "assembly-layer";
  layer.setAttribute("aria-hidden", "true");
  body.append(layer);
  const groups = [
    [".brand [data-assembly-label]", 0, 0.045, "Layout"],
    ["header nav [data-assembly-label]", 0.035, 0.2, "Nav"],
    ["[data-assembly=first-name]", 0.02, 0.22, "Type"],
    ["[data-assembly=last-name]", 0.22, 0.4, "Type"],
    ["[data-assembly=profile-heading]", 0.28, 0.47, "Type"],
    ["[data-assembly=profile-intro]", 0.45, 0.68, "Type"],
    ["[data-assembly=cover-title]", 0.52, 0.64, "Type"],
    ["[data-assembly=cta]", 0.69, 0.77, "Layout"],
    [
      "[data-assembly=projects-heading],[data-assembly=project-title],[data-assembly=project-summary]",
      0.4,
      0.9,
      "Index",
    ],
    ["[data-assembly=footer-heading]", 0.8, 0.86, "Layout"],
    ["footer [data-assembly-label]", socialStart, 1, "Nav"],
  ] as const;
  const scripts = groups.map(([selector, start, end, name]) => {
    const labels = Array.from(
      document.querySelectorAll<HTMLElement>(selector),
      (element) => prepareLabel(element, segmenter),
    );
    const social = selector.startsWith("footer ");
    return {
      labels,
      windows: social
        ? labels.map((_, index) => {
            const window = socialWindow(index, labels.length);
            return [window.placed, window.end] as const;
          })
        : intervals(
            labels.map((label) => label.length),
            start,
            end,
          ),
      cursor: assemblyAgent(layer, name, "type"),
    };
  });
  const viewport = rail?.querySelector<HTMLElement>(".window");
  const imageCursor = assemblyAgent(layer, "Image", "drag");
  const profileCursor = assemblyAgent(layer, "Layout rule", "draw");
  const guideCursor = assemblyAgent(layer, "Layout", "align");
  const rowCursor = assemblyAgent(layer, "Row rule", "draw");
  const placeIcons = placeAssemblyIcons(layer);
  const guardrails = document.createElement("div");
  guardrails.className = "assembly-guardrails";
  guardrails.setAttribute("aria-hidden", "true");
  layer.append(guardrails);
  const hero = stage.querySelector("#hero");
  const profile = hero?.querySelector("#about");
  const skip = stage.querySelector(".skip-link");
  const header = stage.querySelector("header");
  const footer = stage.querySelector("footer");
  const posterRange = document.createRange();
  const posterMeasure = document.createElement("canvas").getContext("2d");
  const introCovered = stage.querySelectorAll<HTMLElement>(
    ":scope > :is(header, main, footer)",
  );
  const handles = [0, 1, 2, 3].map((i) => {
    const handle = document.createElement("i");
    handle.className = "assembly-handle";
    handle.style.left = i % 2 ? "100%" : "0";
    handle.style.top = i > 1 ? "100%" : "0";
    handle.setAttribute("aria-hidden", "true");
    media?.append(handle);
    return handle;
  });
  const still = img?.getAttribute("src");
  let gifReady = false;
  let frame = 0;
  let started: number | undefined;
  let complete = false;
  let loadingDeadline = 0;
  let minimumSplash = 0;

  function setOpening(opening: boolean) {
    body.toggleAttribute("data-opening", opening);
    for (const section of introCovered) section.inert = opening;
  }

  function render(progress: number) {
    const drawing = progress < 1;
    const animate = !reduced.matches;
    const compact = animate && desktop.matches;
    rail?.toggleAttribute("data-assembling", compact);
    rail?.toggleAttribute("data-loop-ready", compact && !drawing);
    body.toggleAttribute("data-drawing", drawing);
    const focused = document.activeElement;
    const writingRows = compact && progress >= 0.4 && progress < 0.9;

    rail?.toggleAttribute("data-writing-rows", writingRows);
    if (viewport && !writingRows) viewport.scrollTop = 0;
    rowCursor.clear();
    for (const { labels, windows, cursor } of scripts) {
      cursor.clear();
      labels.forEach(({ element, length, reveal }, index) => {
        const [a, b] = windows[index]!;
        const q =
          focused?.matches(":is(a,summary,button):focus-visible") &&
          focused.contains(element)
            ? 1
            : clamp((progress - a) / (b - a));
        const row =
          element.dataset.assembly === "project-summary"
            ? element.closest("li")
            : null;
        const typing = clamp((q - 0.27) / (row ? 0.48 : 0.56));
        const n = characterCount(length, typing, 0, 1);
        const { caret, probe } = reveal(n, typing > 0 && typing < 1);
        const rule = clamp((q - 0.74) / 0.23);
        row?.style.setProperty("--row-guide", String(rule));
        if (q <= 0 || q >= 1 || !element.getClientRects().length) return;
        if (
          viewport &&
          writingRows &&
          viewport.contains(element) &&
          !viewport.contains(focused)
        ) {
          const line = (probe ?? caret).getBoundingClientRect();
          const bottom = viewport.getBoundingClientRect().bottom;
          viewport.scrollTop = Math.max(
            0,
            viewport.scrollTop + line.bottom - bottom + 3,
          );
        }
        if (row && q > 0.7) {
          const clip = viewport?.getBoundingClientRect();
          let line = row.getBoundingClientRect();
          if (clip && viewport && writingRows && !viewport.contains(focused)) {
            viewport.scrollTop += Math.max(0, line.bottom - clip.bottom + 3);
            line = row.getBoundingClientRect();
          }
          if (
            !clip ||
            (line.bottom >= clip.top && line.bottom <= clip.bottom + 1)
          )
            rowCursor.move(
              line.left + line.width * rule,
              line.bottom - 1,
              clamp((q - 0.7) / 0.3),
            );
        }
        const rect = element.getBoundingClientRect();
        const masthead = element.closest("#nameplate");
        const bounds =
          masthead && posterMeasure
            ? posterInkBounds(element, posterRange, posterMeasure, rect)
            : rect;
        const r = (probe ?? caret).getBoundingClientRect();
        const clip = element.closest(".window")?.getBoundingClientRect();
        if (clip && (r.bottom > clip.bottom + 1 || r.top < clip.top - 1))
          return;
        const box = clamp((q - 0.14) / 0.1);
        if (box > 0 && q < 0.86) cursor.frame(bounds, box);
        const returning = clamp((q - 0.24) / 0.03);
        const typingBottom = masthead ? bounds.bottom : r.bottom;
        const x =
          q < 0.24
            ? bounds.left + bounds.width * box
            : bounds.right + (r.right - bounds.right) * returning;
        const y =
          q < 0.24
            ? bounds.top + bounds.height * box
            : bounds.bottom + (typingBottom - bounds.bottom) * returning;
        cursor.move(x, y, q);
      });
    }

    guardrails.hidden = !drawing || progress === 0 || progress >= 0.93;
    if (!guardrails.hidden && hero) {
      const bounds = hero.getBoundingClientRect();
      guardrails.style.setProperty(
        "--axis",
        `${bounds.left + bounds.width / 2}px`,
      );
      guardrails.style.setProperty("--cross", `${Math.max(0, bounds.top)}px`);
      guardrails.style.setProperty(
        "--alignment",
        String(clamp(progress / 0.17)),
      );
      guardrails.style.opacity = String(
        clamp(progress * 14) * clamp((0.93 - progress) * 12),
      );
    }
    const guide = clamp(progress / 0.14);
    const railGuide = clamp((progress - 0.37) / 0.08);
    const footerGuide = clamp((progress - 0.77) / 0.08);
    body.style.setProperty("--rail-guide", String(railGuide));
    body.style.setProperty("--footer-guide", String(footerGuide));
    body.toggleAttribute("data-building", guide < 1);
    body.style.setProperty("--guide", String(guide));
    guideCursor.clear();
    profileCursor.clear();
    if (profile && innerWidth > 840 && railGuide > 0 && railGuide < 1) {
      const bounds = profile.getBoundingClientRect();
      profileCursor.move(
        bounds.right - 1,
        bounds.top + bounds.height * railGuide,
        railGuide,
      );
    }
    if (header && progress > 0 && progress < 0.16)
      guideCursor.move(
        header.clientWidth * guide,
        header.getBoundingClientRect().bottom,
        progress / 0.16,
      );
    if (
      rail &&
      railGuide > 0 &&
      (railGuide < 1 || progress < 0.47) &&
      progress > 0.36
    ) {
      const bounds = rail.getBoundingClientRect();
      if (innerWidth > 840)
        guideCursor.move(
          bounds.left,
          bounds.top + bounds.height * railGuide,
          clamp((progress - 0.36) / 0.11),
        );
      else
        guideCursor.move(
          bounds.left + bounds.width * railGuide,
          bounds.top,
          clamp((progress - 0.36) / 0.11),
        );
    }
    if (
      footer &&
      footerGuide > 0 &&
      (footerGuide < 1 || progress < 0.87) &&
      progress > 0.76
    ) {
      const bounds = footer.getBoundingClientRect();
      guideCursor.move(
        bounds.left + bounds.width * footerGuide,
        bounds.top,
        clamp((progress - 0.76) / 0.11),
      );
    }
    imageCursor.clear();
    if (media && img && still) {
      const placement = clamp((progress - 0.17) / 0.38);
      const move = clamp((progress - 0.22) / 0.27);
      const ease = move * move * (3 - 2 * move);
      const scale = 0.32 + 0.68 * clamp((progress - 0.26) / 0.26);
      media.style.transform =
        placement === 1
          ? ""
          : `translate(${(1 - ease) * 29}%,${(1 - ease) * 14}%) rotate(${-7 * (1 - ease)}deg) scale(${scale})`;
      media.style.opacity = String(clamp(placement * 5));
      media.toggleAttribute("data-placing", placement > 0 && placement < 1);
      if (progress > 0.16 && progress < 0.58) {
        const r = handles[3]!.getBoundingClientRect();
        imageCursor.move(
          r.x + r.width / 2,
          r.y + r.height / 2,
          (progress - 0.16) / 0.42,
        );
      }
      const src =
        animate && gifReady && placement === 1 ? media.dataset.gifSrc : still;
      if (src && img.getAttribute("src") !== src) img.src = src;
    }
    placeIcons(progress, focused);
  }

  function finish() {
    cancelAnimationFrame(frame);
    clearTimeout(loadingDeadline);
    clearTimeout(minimumSplash);
    complete = true;
    render(1);
    setOpening(false);
    body.setAttribute("data-assembly-complete", "");
  }

  function draw(now: number) {
    started ??= now;
    const progress = clamp((now - started) / assemblyDurationMs);
    if (progress === 1) {
      finish();
      return;
    }
    render(progress);
    setOpening(false);
    frame = requestAnimationFrame(draw);
  }

  skip?.addEventListener("click", finish);
  reduced.addEventListener("change", finish);
  desktop.addEventListener("change", () => {
    if (complete) render(1);
  });

  if (reduced.matches || location.hash) {
    finish();
    return;
  }

  const artwork = new Image();
  if (media?.dataset.gifSrc) artwork.src = media.dataset.gifSrc;
  const decoded = Promise.resolve().then(() => artwork.decode?.());

  if (returning) {
    finish();
    void decoded.then(
      () => {
        gifReady = artwork.naturalWidth > 0;
        if (gifReady) render(1);
      },
      () => {},
    );
    return;
  }

  setOpening(true);
  const deadline = new Promise<void>((resolve) => {
    loadingDeadline = window.setTimeout(resolve, 2400);
  });
  const ready = Promise.allSettled([
    document.fonts.ready,
    decoded,
    Promise.resolve().then(() => img?.decode?.()),
  ]);
  const splash = new Promise<void>((resolve) => {
    // Give the third dot a painted frame before handing off to the swarm.
    minimumSplash = window.setTimeout(resolve, 1600);
  });
  void Promise.all([splash, Promise.race([ready, deadline])]).then(() => {
    clearTimeout(loadingDeadline);
    if (!complete) {
      gifReady = artwork.complete && artwork.naturalWidth > 0;
      frame = requestAnimationFrame(draw);
    }
  });
}
