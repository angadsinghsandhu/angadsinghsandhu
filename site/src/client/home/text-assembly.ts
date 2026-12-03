export function characterCount(
  length: number,
  progress: number,
  start: number,
  end: number,
) {
  return Math.floor(
    length * Math.max(0, Math.min(1, (progress - start) / (end - start))),
  );
}

// The transformed nameplate line box includes leading above its painted capitals.
export function posterInkBounds(
  element: HTMLElement,
  range: Range,
  context: CanvasRenderingContext2D,
  bounds: DOMRect,
) {
  const { fontFamily, fontSize, fontWeight, letterSpacing } =
    getComputedStyle(element);
  context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
  context.letterSpacing = letterSpacing;
  const ink = context.measureText("ANGAD SANDHU");
  const word = context.measureText(element.textContent.trim().toUpperCase());
  const fontHeight = ink.fontBoundingBoxAscent + ink.fontBoundingBoxDescent;
  if (!fontHeight || !word.width) return bounds;
  range.selectNodeContents(element);
  const line = range.getBoundingClientRect();
  const scale = line.height / fontHeight;
  const baseline = line.top + ink.fontBoundingBoxAscent * scale;
  const scaleX = bounds.width / word.width;
  return new DOMRect(
    bounds.left - word.actualBoundingBoxLeft * scaleX - 2,
    baseline - ink.actualBoundingBoxAscent * scale - 2,
    (word.actualBoundingBoxLeft + word.actualBoundingBoxRight) * scaleX + 4,
    (ink.actualBoundingBoxAscent + ink.actualBoundingBoxDescent) * scale + 4,
  );
}

const symbols = "!@#$%&*+/<>?";

export function prepareLabel(element: HTMLElement, segmenter: Intl.Segmenter) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const nodes: Text[] = [];
  while (walker.nextNode()) nodes.push(walker.currentNode as Text);
  const runs = nodes.map((node) => {
    const full = node.data;
    const offsets = Array.from(segmenter.segment(full), (part) => part.index);
    offsets.push(full.length);
    const tail = document.createElement("span");
    tail.dataset.untyped = "";
    node.after(tail);
    return { node, full, offsets, tail };
  });
  const first = runs.find(({ full }) => /\S/u.test(full));
  const start = first?.full.search(/\S/u) ?? 0;
  const firstEnd = first?.offsets.find((end) => end > start) ?? start;
  const length = runs.reduce((sum, run) => sum + run.offsets.length - 1, 0);
  element.dataset.length = String(length);
  let previous = -1;
  let previousCipher = false;
  const caret = document.createRange();
  let probe: HTMLElement | undefined;
  return {
    element,
    length,
    reveal(count: number, cipher = false) {
      if (count !== previous || cipher !== previousCipher) {
        probe = undefined;
        let nextGlyph = cipher;
        let left = count;
        for (const { node, full, offsets, tail } of runs) {
          const size = offsets.length - 1;
          const n = Math.min(size, left);
          const offset = offsets[n]!;
          node.data = full.slice(0, offset);
          tail.textContent = full.slice(offset);
          if (nextGlyph && n < size) {
            nextGlyph = false;
            const nextOffset = offsets[n + 1]!;
            const glyph = full.slice(offset, nextOffset);
            if (glyph.trim()) {
              probe = document.createElement("span");
              const seed = count + glyph.charCodeAt(0);
              probe.dataset.cipher = symbols[seed % symbols.length]!;
              probe.dataset.cipherNext = symbols[(seed + 5) % symbols.length]!;
              probe.dataset.clear = probe.textContent = glyph;
              tail.replaceChildren(probe, full.slice(nextOffset));
            }
          }
          if (left > 0 && n > 0) {
            caret.setStart(node, offsets[n - 1]!);
            caret.setEnd(node, offset);
          }
          left -= n;
        }
        if (!count && first?.tail.firstChild instanceof Text) {
          caret.setStart(first.tail.firstChild, start);
          caret.setEnd(first.tail.firstChild, firstEnd);
        }
        previous = count;
        previousCipher = cipher;
        element.dataset.typed = String(count);
      }
      return { caret, probe };
    },
  };
}
