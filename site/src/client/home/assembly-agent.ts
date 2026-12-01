export function clamp(value: number) {
  return Math.max(0, Math.min(1, value));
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
      selection.style.width = `${width}px`;
      selection.style.height = `${height}px`;
      outline.style.clipPath = `inset(0 ${(1 - progress) * 100}% 0 0)`;
      measure.textContent = `${width} × ${height}`;
      measure.hidden = progress < 0.92;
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
    ["social", 0.84, 0.995],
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
      start: start + ((end - start) * index) / matches.length,
      end: start + ((end - start) * (index + 1)) / matches.length,
      offset: 0,
    }));
  });

  return (phase: number, socialPhase: number, focus: Element | null) => {
    cursor.clear();
    for (const icon of icons) {
      const { element, kind, start, end } = icon;
      const progress =
        focus?.matches("a,summary,button") && focus.contains(element)
          ? 1
          : clamp(
              ((kind === "social" ? socialPhase : phase) - start) /
                (end - start),
            );
      const placement = clamp((progress - 0.14) / 0.68);
      if (progress > 0 && progress < 1 && element.getClientRects().length) {
        const bounds = element.getBoundingClientRect();
        const left = bounds.left - icon.offset;
        icon.offset = interpolate(-left - bounds.width, 0, placement);
        cursor.move(
          left + icon.offset + bounds.width,
          bounds.top + bounds.height / 2,
          progress,
        );
      } else {
        icon.offset = 0;
      }
      element.style.translate = icon.offset ? `${icon.offset}px 0` : "";
      element.style.opacity = progress > 0.14 ? "1" : "0";
    }
  };
}
