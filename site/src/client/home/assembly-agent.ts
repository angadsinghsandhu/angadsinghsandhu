export function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
}

export const socialStart = 0.81;

export function socialWindow(index: number, count: number) {
  const span = (1 - socialStart) / count;
  const start = socialStart + index * span;
  return { start, end: Math.min(1, start + span), placed: start + span * 0.63 };
}

function interpolate(start: number, end: number, progress: number) {
  const eased = progress * progress * (3 - 2 * progress);
  return start + (end - start) * eased;
}

export function assemblyAgent(
  layer: HTMLElement,
  name: string,
  action: string,
) {
  const cursor = document.createElement("div");
  const badge = document.createElement("span");
  cursor.className = "assembly-agent";
  cursor.dataset.agent = name;
  cursor.setAttribute("aria-hidden", "true");
  badge.textContent = `${name} · ${action}`;
  cursor.append(badge);
  if (name === "Icons") {
    const click = document.createElement("i");
    click.className = "assembly-click";
    cursor.append(click);
  }

  const selection = document.createElement("div");
  selection.className = "assembly-selection";
  selection.setAttribute("aria-hidden", "true");
  const outline = document.createElement("i");
  const measure = document.createElement("span");
  measure.className = "assembly-measure";
  selection.append(outline, measure);
  layer.append(cursor, selection);

  function clear() {
    cursor.hidden = true;
    selection.hidden = true;
  }
  clear();

  return {
    clear,
    click(strength: number) {
      cursor.style.setProperty("--click", String(strength));
    },
    move(x: number, y: number, progress: number) {
      if (progress <= 0 || progress >= 1 || y < 0 || y > innerHeight) return;
      if (progress < 0.14) x = interpolate(-28, x, progress / 0.14);
      else if (progress > 0.86)
        x = interpolate(x, innerWidth + 28, (progress - 0.86) / 0.14);
      cursor.hidden = false;
      cursor.style.transform = `translate(${x}px,${y}px)`;
      cursor.toggleAttribute("data-badge-left", x > innerWidth - 116);
    },
    frame(bounds: DOMRect, progress: number) {
      if (
        !bounds.width ||
        !bounds.height ||
        bounds.bottom < 0 ||
        bounds.top > innerHeight
      )
        return;
      const width = Math.round(bounds.width);
      const height = Math.round(bounds.height);
      selection.hidden = false;
      selection.style.transform = `translate(${bounds.left}px,${bounds.top}px)`;
      selection.style.width = `${bounds.width * progress}px`;
      selection.style.height = `${bounds.height * progress}px`;
      measure.textContent = `${width} × ${height}`;
      measure.hidden = progress < 1;
      selection.toggleAttribute(
        "data-measure-above",
        bounds.bottom + 20 > innerHeight,
      );
    },
  };
}

export function placeAssemblyIcons(layer: HTMLElement) {
  const cursor = assemblyAgent(layer, "Icons", "place");
  const intervals = [
    ["menu", 0.17, 0.23],
    ["cover", 0.63, 0.71],
    ["resume", 0.74, 0.81],
    ["social", socialStart, 1],
  ] as const;
  const icons = intervals.flatMap(([kind, start, end]) => {
    const matches = Array.from(
      document.querySelectorAll<HTMLElement | SVGElement>(
        `[data-assembly-icon=${kind}]`,
      ),
    );
    return matches.map((element, index) => ({
      element,
      kind,
      start:
        kind === "social" ? socialWindow(index, matches.length).start : start,
      end: kind === "social" ? socialWindow(index, matches.length).placed : end,
    }));
  });

  return (
    phaseFor: (
      element: HTMLElement | SVGElement,
      kind: string,
      start: number,
      end: number,
    ) => number,
    focus: Element | null,
  ) => {
    cursor.clear();
    for (const icon of icons) {
      const { element, kind, start, end } = icon;
      const progress =
        focus?.matches(":is(a,summary,button):focus-visible") &&
        focus.contains(element)
          ? 1
          : phaseFor(element, kind, start, end);
      const social = kind === "social";
      const reveal = social ? 0.85 : 0.7;
      if (progress > 0 && progress < 1 && element.getClientRects().length) {
        const bounds = element.getBoundingClientRect();
        const box = clamp((progress - 0.14) / 0.16);
        const center = clamp((progress - 0.3) / 0.08);
        const x = bounds.left + bounds.width * interpolate(box, 0.5, center);
        const y = bounds.top + bounds.height * interpolate(box, 0.5, center);
        if (box > 0) cursor.frame(bounds, box);
        cursor.move(x, y, progress);
        cursor.click(
          Math.max(
            0,
            1 -
              Math.abs(progress - (social ? 0.47 : 0.48)) /
                (social ? 0.08 : 0.052),
            1 -
              Math.abs(progress - (social ? 0.77 : 0.67)) /
                (social ? 0.08 : 0.052),
          ),
        );
      }
      element.style.opacity = progress >= reveal ? "1" : "0";
      if (kind === "cover") {
        const stroke = 1 - clamp((progress - reveal) / 0.16);
        element.style.setProperty("--arrow-offset", String(stroke));
      }
    }
  };
}
