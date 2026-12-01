import {
  assemblyAgent,
  clamp,
  placeAssemblyIcons,
  socialStart,
  socialWindow,
} from "./assembly-agent";
import { characterCount, posterInkBounds, prepareLabel } from "./text-assembly";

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
  const missedOpening =
    intro && getComputedStyle(intro).visibility === "hidden";
  body.setAttribute("data-assembly-ready", "");
  if (
    !stage ||
    missedOpening ||
    !globalThis.Intl?.Segmenter ||
    !globalThis.ResizeObserver ||
    !globalThis.matchMedia ||
    !document.createRange().getBoundingClientRect
  )
    return;
  const reduced = matchMedia(
    "(prefers-reduced-motion: reduce), (forced-colors: active)",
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
      social,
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
  const socialIcons = Array.from(
    footer?.querySelectorAll("[data-assembly-icon=social]") ?? [],
  );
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
  let warmCover: HTMLImageElement | undefined;
  let skipped = false;
  let frame = 0;
  let measurePin = true;
  let fitsPinned = false;
  function draw() {
    frame = 0;
    if (!stage) return;
    const animate = !reduced.matches && !skipped;
    const canPin = animate && innerWidth > 840;
    const previousScroll = canPin && measurePin ? scrollY : 0;
    if (canPin && measurePin) {
      // Measuring the compact layout mid-scroll can clamp the fallback's scroll position.
      rail?.setAttribute("data-assembling", "");
      fitsPinned = stage.scrollHeight <= innerHeight + 1;
      measurePin = false;
    }
    const pin = canPin && fitsPinned;
    body.toggleAttribute("data-pinned", pin);
    rail?.toggleAttribute("data-assembling", pin);
    if (previousScroll && scrollY < previousScroll) scrollTo(0, previousScroll);
    const distance = document.documentElement.scrollHeight - innerHeight;
    const y = scrollY;
    const drawing = animate && distance >= 90;
    const p = drawing ? clamp(y / distance) : 1;
    const scrollPhase = pin
      ? p
      : drawing
        ? clamp(y / Math.min(180, distance))
        : 1;
    body.toggleAttribute("data-drawing", drawing);
    const opening = drawing && y === 0;
    if (body.hasAttribute("data-opening") !== opening) {
      body.toggleAttribute("data-opening", opening);
      for (const section of introCovered) section.inert = opening;
    }
    if (opening && !warmCover && media?.dataset.gifSrc) {
      warmCover = new Image();
      warmCover.fetchPriority = "low";
      warmCover.src = media.dataset.gifSrc;
    }
    const focused = document.activeElement;
    const writingRows = pin && p >= 0.4 && p < 0.9;
    const visibleHeight = innerHeight;

    function flowPhase(element: Element, a: number, b: number, entryInset = 0) {
      if (p === 1) return 1;
      const top = element.getBoundingClientRect().top + y;
      if (top < visibleHeight || element.closest("header, #nameplate")) {
        const phase = element.closest("header")
          ? clamp(y / Math.min(100, distance))
          : scrollPhase;
        return clamp((phase - a) / (b - a));
      }
      const start = top - visibleHeight + entryInset;
      const end = Math.min(
        distance,
        start + Math.min(128, visibleHeight * 0.2),
      );
      return end > start ? clamp((y - start) / (end - start)) : 0;
    }

    let socialPhase = scrollPhase;
    if (!pin && drawing && socialIcons.length) {
      // Give every icon a full turn after its box is inside the viewport.
      const turn = socialIcons.reduce((available, icon, index) => {
        const entry = Math.max(
          0,
          icon.getBoundingClientRect().bottom + y - visibleHeight + 2,
        );
        return Math.min(
          available,
          (distance - entry) / (socialIcons.length - index),
        );
      }, 45);
      const duration = turn * socialIcons.length;
      if (duration > 0) {
        socialPhase =
          socialStart +
          clamp(1 - (distance - y) / duration) * (1 - socialStart);
      }
    }

    rail?.toggleAttribute("data-writing-rows", writingRows);
    if (viewport && (!writingRows || p <= 0.4)) viewport.scrollTop = 0;
    rowCursor.clear();
    for (const { labels, social, windows, cursor } of scripts) {
      cursor.clear();
      labels.forEach(({ element, length, reveal }, index) => {
        const [a, b] = windows[index]!;
        const q =
          focused?.matches(":is(a,summary,button):focus-visible") &&
          focused.contains(element)
            ? 1
            : pin || social
              ? clamp(((social ? socialPhase : p) - a) / (b - a))
              : flowPhase(element, a, b);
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

    guardrails.hidden = !drawing || opening || scrollPhase >= 0.93;
    if (!guardrails.hidden && hero) {
      const bounds = hero.getBoundingClientRect();
      guardrails.style.setProperty(
        "--axis",
        `${bounds.left + bounds.width / 2}px`,
      );
      guardrails.style.setProperty("--cross", `${Math.max(0, bounds.top)}px`);
      guardrails.style.setProperty(
        "--alignment",
        String(clamp(scrollPhase / 0.17)),
      );
      guardrails.style.opacity = String(
        clamp(scrollPhase * 14) * clamp((0.93 - scrollPhase) * 12),
      );
    }
    const guide = clamp(scrollPhase / 0.14);
    const guideInView = (target: HTMLElement | null | undefined) =>
      target
        ? clamp((visibleHeight - target.getBoundingClientRect().top) / 64)
        : 1;
    const railGuide = Math.min(
      clamp((scrollPhase - 0.37) / 0.08),
      pin || !drawing ? 1 : guideInView(rail),
    );
    const footerGuide = Math.min(
      clamp((scrollPhase - 0.77) / 0.08),
      pin || !drawing ? 1 : guideInView(footer),
    );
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
    if (header && scrollPhase > 0 && scrollPhase < 0.16)
      guideCursor.move(
        header.clientWidth * guide,
        header.getBoundingClientRect().bottom,
        scrollPhase / 0.16,
      );
    if (
      rail &&
      railGuide > 0 &&
      (railGuide < 1 || scrollPhase < 0.47) &&
      scrollPhase > 0.36
    ) {
      const bounds = rail.getBoundingClientRect();
      if (innerWidth > 840)
        guideCursor.move(
          bounds.left,
          bounds.top + bounds.height * railGuide,
          pin ? clamp((scrollPhase - 0.36) / 0.11) : railGuide,
        );
      else
        guideCursor.move(
          bounds.left + bounds.width * railGuide,
          bounds.top,
          pin ? clamp((scrollPhase - 0.36) / 0.11) : railGuide,
        );
    }
    if (
      footer &&
      footerGuide > 0 &&
      (footerGuide < 1 || scrollPhase < 0.87) &&
      scrollPhase > 0.76
    ) {
      const bounds = footer.getBoundingClientRect();
      guideCursor.move(
        bounds.left + bounds.width * footerGuide,
        bounds.top,
        pin ? clamp((scrollPhase - 0.76) / 0.11) : footerGuide,
      );
    }
    imageCursor.clear();
    if (media && img && still) {
      const placement = clamp((scrollPhase - 0.17) / 0.38);
      const move = clamp((scrollPhase - 0.22) / 0.27);
      const ease = move * move * (3 - 2 * move);
      const scale = 0.32 + 0.68 * clamp((scrollPhase - 0.26) / 0.26);
      media.style.transform =
        placement === 1
          ? ""
          : `translate(${(1 - ease) * 29}%,${(1 - ease) * 14}%) rotate(${-7 * (1 - ease)}deg) scale(${scale})`;
      media.style.opacity = String(clamp(placement * 5));
      media.toggleAttribute("data-placing", placement > 0 && placement < 1);
      if (scrollPhase > 0.16 && scrollPhase < 0.58) {
        const r = handles[3]!.getBoundingClientRect();
        imageCursor.move(
          r.x + r.width / 2,
          r.y + r.height / 2,
          (scrollPhase - 0.16) / 0.42,
        );
      }
      const src = animate && placement === 1 ? media.dataset.gifSrc : still;
      if (src && img.getAttribute("src") !== src) img.src = src;
    }
    placeIcons((element, kind, start, end) => {
      if (pin || kind === "social")
        return clamp(
          ((kind === "social" ? socialPhase : scrollPhase) - start) /
            (end - start),
        );
      return flowPhase(
        element,
        start,
        end,
        element.getBoundingClientRect().height / 2,
      );
    }, focused);
    if (rail) {
      // Focusing a clipped row can nudge the outer scroll slightly upward.
      const loopStart = rail.hasAttribute("data-loop-ready") ? 0.91 : 0.99;
      rail.toggleAttribute(
        "data-loop-ready",
        !reduced.matches && (pin || skipped) && p >= loopStart,
      );
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  function scheduleMeasure() {
    measurePin = true;
    schedule();
  }

  skip?.addEventListener("click", () => {
    skipped = true;
    draw();
  });
  reduced.addEventListener("change", scheduleMeasure);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", scheduleMeasure);
  addEventListener("pageshow", schedule);
  document.addEventListener("focusin", schedule);
  document.addEventListener("focusout", schedule);
  new ResizeObserver(schedule).observe(stage);
  void document.fonts.ready.then(scheduleMeasure);
  draw();
}
