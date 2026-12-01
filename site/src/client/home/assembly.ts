import { characterCount, prepareLabel } from "./text-assembly";

export function intervals(lengths: number[], start: number, end: number) {
  const total = lengths.reduce((a, b) => a + b, 0);
  let offset = 0;
  return lengths.map((length) => {
    const left = start + ((end - start) * offset) / total;
    offset += length;
    return [left, start + ((end - start) * offset) / total] as const;
  });
}

const clamp = (value: number) => Math.max(0, Math.min(1, value));
function agent(name: string) {
  const cursor = document.createElement("div");
  const label = document.createElement("span");
  label.textContent = name;
  cursor.append(label);
  cursor.className = "assembly-agent";
  cursor.setAttribute("aria-hidden", "true");
  cursor.hidden = true;
  document.body.append(cursor);
  return cursor;
}

export function initializeAssembly() {
  const body = document.body;
  const stage = document.querySelector<HTMLElement>(".assembly-stage");
  const controls = document.querySelector<HTMLElement>(".assembly-controls");
  const rail = document.querySelector<HTMLElement>("[data-project-rail]");
  const media = document.querySelector<HTMLElement>("[data-cover-media]");
  const img = media?.querySelector("img");
  const jump = controls?.querySelector<HTMLButtonElement>("[data-jump]");
  const art = controls?.querySelector<HTMLButtonElement>("[data-art]");
  const meter = controls?.querySelector("progress");
  const status = controls?.querySelector<HTMLElement>("[data-assembly-status]");
  const intro = stage?.querySelector(".assembly-intro");
  const missedOpening =
    intro && getComputedStyle(intro).visibility === "hidden";
  body.setAttribute("data-assembly-ready", "");
  if (
    !stage ||
    !controls ||
    !jump ||
    !art ||
    !meter ||
    !status ||
    missedOpening ||
    !globalThis.Intl?.Segmenter ||
    !globalThis.ResizeObserver ||
    !globalThis.matchMedia ||
    !document.createRange().getBoundingClientRect
  )
    return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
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
    ["footer [data-assembly-label]", 0.84, 0.98, "Nav"],
  ] as const;
  const scripts = groups.map(([selector, start, end, name]) => {
    const labels = Array.from(
      document.querySelectorAll<HTMLElement>(selector),
      (element) => prepareLabel(element, segmenter),
    );
    return {
      labels,
      windows: intervals(
        labels.map((label) => label.length),
        start,
        end,
      ),
      cursor: agent(name + " · type"),
    };
  });
  const viewport = rail?.querySelector<HTMLElement>(".window");
  const imageCursor = agent("Image · drag");
  const guideCursor = agent("Layout · align");
  const header = stage.querySelector("header");
  const footer = stage.querySelector("footer");
  const introCovered = stage.querySelectorAll<HTMLElement>(
    ":scope > :is(.skip-link, header, main, footer)",
  );
  const arrow = document.querySelector<HTMLElement>(
    "[data-assembly=cover-arrow]",
  );
  const ctaArrow = document.querySelector<HTMLElement>(
    "#resume > span:last-child",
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
  let paused = false,
    skipped = false,
    frame = 0;
  function position(cursor: HTMLElement, x: number, y: number) {
    cursor.hidden = false;
    cursor.style.transform = `translate(${x}px,${y}px)`;
    const badge = cursor.firstElementChild!.getBoundingClientRect();
    cursor.toggleAttribute("data-badge-left", x + 6 + badge.width > innerWidth);
  }
  function draw() {
    frame = 0;
    if (!stage || !controls || !jump || !art || !meter || !status) return;
    const animate = !reduced.matches;
    const canPin = animate && innerWidth > 840;
    controls.hidden = !animate;
    rail?.toggleAttribute("data-assembling", canPin);
    const pin = canPin && stage.scrollHeight <= innerHeight + 1;
    body.toggleAttribute("data-pinned", pin);
    rail?.toggleAttribute("data-assembling", pin);
    const distance = document.documentElement.scrollHeight - innerHeight;
    const y = scrollY;
    const p = animate && !skipped && distance > 0 ? clamp(y / distance) : 1;
    const drawing = animate && !skipped && distance > 0;
    const scrollPhase = pin
      ? p
      : drawing
        ? clamp(y / Math.min(180, distance))
        : 1;
    body.toggleAttribute("data-drawing", drawing);
    const opening = animate && !skipped && distance > 0 && y === 0;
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
    const visibleHeight =
      innerHeight - (innerWidth <= 840 ? controls.offsetHeight : 0);

    function flowCount(
      element: HTMLElement,
      length: number,
      a: number,
      b: number,
    ) {
      if (p === 1) return length;
      const top = element.getBoundingClientRect().top + y;
      if (top < innerHeight || element.closest("header, #nameplate"))
        return characterCount(length, scrollPhase, a, b);
      const start = top - visibleHeight;
      const end = Math.min(
        distance,
        start + Math.min(128, visibleHeight * 0.2),
      );
      return end > start ? characterCount(length, y, start, end) : 0;
    }
    rail?.toggleAttribute("data-writing-rows", writingRows);
    if (viewport && (!writingRows || p <= 0.4)) viewport.scrollTop = 0;
    for (const { labels, windows, cursor } of scripts) {
      cursor.hidden = true;
      labels.forEach(({ element, length, reveal }, index) => {
        const [a, b] = windows[index]!;
        const n =
          focused?.matches("a,summary,button") && focused.contains(element)
            ? length
            : pin
              ? characterCount(length, p, a, b)
              : flowCount(element, length, a, b);
        const caret = reveal(n);
        if (element.dataset.assembly === "project-summary")
          element
            .closest("li")
            ?.style.setProperty("--row-guide", String(length ? n / length : 1));
        if (n > 0 && n < length && element.getClientRects().length) {
          if (
            viewport &&
            writingRows &&
            viewport.contains(element) &&
            !viewport.contains(focused)
          ) {
            const line = caret.getBoundingClientRect();
            const bottom = viewport.getBoundingClientRect().bottom;
            viewport.scrollTop = Math.max(
              0,
              viewport.scrollTop + line.bottom - bottom + 3,
            );
          }
          const r = caret.getBoundingClientRect();
          const clip = element.closest(".window")?.getBoundingClientRect();
          const inView = pin || (r.top >= 0 && r.bottom <= visibleHeight);
          if (
            inView &&
            (!clip || (r.bottom <= clip.bottom + 1 && r.top >= clip.top - 1))
          )
            position(cursor, r.right, r.bottom);
        }
      });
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
    guideCursor.hidden = true;
    if (header && guide > 0 && guide < 1)
      position(
        guideCursor,
        header.clientWidth * guide,
        header.getBoundingClientRect().bottom,
      );
    if (rail && railGuide > 0 && railGuide < 1) {
      const bounds = rail.getBoundingClientRect();
      if (innerWidth > 840)
        position(
          guideCursor,
          bounds.left,
          bounds.top + bounds.height * railGuide,
        );
      else
        position(
          guideCursor,
          bounds.left + bounds.width * railGuide,
          bounds.top,
        );
    }
    if (footer && footerGuide > 0 && footerGuide < 1) {
      const bounds = footer.getBoundingClientRect();
      position(
        guideCursor,
        bounds.left + bounds.width * footerGuide,
        bounds.top,
      );
    }
    imageCursor.hidden = true;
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
      if (placement > 0 && placement < 1) {
        const r = handles[3]!.getBoundingClientRect();
        position(imageCursor, r.x + r.width / 2, r.y + r.height / 2);
      }
      const src =
        animate && placement === 1 && !paused ? media.dataset.gifSrc : still;
      if (src && img.getAttribute("src") !== src) img.src = src;
    }
    if (arrow)
      arrow.style.opacity = String(
        focused?.matches(".cover") ? 1 : clamp((scrollPhase - 0.635) / 0.025),
      );
    if (ctaArrow)
      ctaArrow.style.opacity = String(
        focused?.id === "resume" ? 1 : clamp((scrollPhase - 0.75) / 0.02),
      );
    rail?.toggleAttribute("data-loop-ready", pin && p >= 0.9);
    meter.value = p;
    jump.hidden = distance <= 0;
    jump.textContent = p >= 0.999 ? "Replay assembly" : "Skip assembly";
    art.textContent = paused ? "Play artwork" : "Pause artwork";
    status.textContent =
      p >= 0.999
        ? "Assembly complete"
        : p < 0.02
          ? "Scroll to assemble ↓"
          : !pin
            ? "Setting type"
            : p < 0.4
              ? "Setting type and guides"
              : p < 0.55
                ? "Placing the cover"
                : "Composing the project index";
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  jump.addEventListener("click", () => {
    skipped = meter.value < 0.999;
    scrollTo({
      top:
        skipped && body.hasAttribute("data-pinned")
          ? document.documentElement.scrollHeight
          : 0,
      behavior: "instant",
    });
    draw();
  });
  art.hidden = !img;
  art.addEventListener("click", () => {
    paused = !paused;
    draw();
  });
  reduced.addEventListener("change", schedule);
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  addEventListener("pageshow", schedule);
  document.addEventListener("focusin", schedule);
  document.addEventListener("focusout", schedule);
  new ResizeObserver(schedule).observe(stage);
  void document.fonts.ready.then(schedule);
  draw();
}
