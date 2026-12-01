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
        previous = count;
        previousCipher = cipher;
        element.dataset.typed = String(count);
      }
      return { caret, probe };
    },
  };
}
