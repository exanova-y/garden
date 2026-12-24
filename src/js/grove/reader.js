// Reading a page: a tap on a sheet in the forest opens the whole of its
// Markdown on a sheet of the same paper, laid over the scene, where the print
// on the tree shows only the opening lines. A plain <dialog>, so Escape, focus
// and screen readers behave as on any page; the forest behind is untouched.

let dialog;

function build(paper) {
  const style = document.createElement("link");
  style.rel = "stylesheet";
  style.href = "/css/grove-reader.css";
  document.head.append(style);
  dialog = document.createElement("dialog");
  dialog.className = "grove-reader";
  dialog.setAttribute("aria-label", "Reading sheet");
  dialog.innerHTML = '<article class="grove-sheet"><div class="grove-prose"></div><form method="dialog"><button>close ×</button></form></article>';
  // The same shaded paper as the sheets on the trees (paper.js), when there is any.
  if (paper) dialog.firstChild.style.backgroundImage = `url(${paper.toDataURL("image/jpeg", 0.85)})`;
  // A tap outside the sheet puts it down.
  dialog.addEventListener("click", event => event.target === dialog && dialog.close());
  // Keys typed while reading (arrows to scroll, W A S D) are not steps in the forest.
  for (const type of ["keydown", "keyup"]) dialog.addEventListener(type, event => event.stopPropagation());
  document.body.append(dialog);
}

export function read(item, paper) {
  if (!dialog) build(paper);
  const prose = dialog.querySelector(".grove-prose");
  prose.innerHTML = item.html;
  for (const link of prose.querySelectorAll("a")) Object.assign(link, { target: "_blank", rel: "noopener" });
  dialog.showModal();
  dialog.firstChild.scrollTop = 0;
}

/**
 * Gives the grove its answers to a pointer: `tapAt(raycaster)` opens the link
 * or the page under a tap and says whether there was one, `hoverAt` says
 * whether a page is under the pointer, `reading()` whether one is open.
 * `pages` are the sheets' meshes, each with `userData.item`.
 */
export function readable(ground, pages, paper) {
  const under = raycaster => raycaster.intersectObjects(pages, false)[0];
  ground.hoverAt = raycaster => Boolean(under(raycaster));
  ground.reading = () => Boolean(dialog?.open);
  ground.tapAt = raycaster => {
    const hit = under(raycaster);
    if (!hit) return false;
    const url = ground.linkAt(raycaster);
    if (url) open(url, "_blank", "noopener");
    else read(hit.object.userData.item, paper);
    return true;
  };
}
