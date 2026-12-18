// Viewport fractions measured from the top. Blend is measured in words.
const reveal = { start: 0.84, end: 0.45, blend: 2 };

export function initWordReveal(paragraph) {
  if (paragraph.childElementCount) return;

  // Keep the original text nodes for Stacki and preserve every space and line break.
  const original = Array.from(paragraph.childNodes);
  const blend = Math.max(1, reveal.blend);
  let count = 0;
  const parts = paragraph.textContent.split(/(\s+)/).map((part) => {
    if (!part.trim()) return part;
    const word = document.createElement("span");
    word.className = "word-reveal_word";
    word.style.setProperty("--_index", String(count++));
    word.textContent = part;
    return word;
  });
  paragraph.style.setProperty("--_blend", String(blend));
  paragraph.replaceChildren(...parts);

  let previous = -1;
  function update() {
    const { top, bottom } = paragraph.getBoundingClientRect();
    const start = Math.max(
      0,
      window.scrollY + top - innerHeight * reveal.start,
    );
    // Give the words room to change even if the paragraph is visible on load.
    const end = Math.max(
      start + innerHeight * 0.2,
      window.scrollY + bottom - innerHeight * reveal.end,
    );
    const progress = Math.min(
      1,
      Math.max(0, (window.scrollY - start) / (end - start)),
    );
    if (progress === previous) return;
    previous = progress;
    paragraph.style.setProperty(
      "--_read",
      String(progress * (count - 1 + blend)),
    );
  }

  const resize = new ResizeObserver(update);
  resize.observe(paragraph);
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
  update();

  return () => {
    resize.disconnect();
    window.removeEventListener("scroll", update);
    window.removeEventListener("resize", update);
    paragraph.style.removeProperty("--_read");
    paragraph.style.removeProperty("--_blend");
    paragraph.replaceChildren(...original);
  };
}
