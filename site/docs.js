// Marks the section being read in the menu.
const links = new Map([...document.querySelectorAll("nav a")].map((link) => [link.hash.slice(1), link]));
const headings = [...document.querySelectorAll("article h2, article h3")].filter((heading) => links.has(heading.id));

function mark() {
  const reading = headings.findLast((heading) => heading.getBoundingClientRect().top < 120) ?? headings[0];
  for (const [id, link] of links) link.toggleAttribute("aria-current", id === reading.id);
}
addEventListener("scroll", mark, { passive: true });
mark();
