/**
 * A ref for text that is not part of the page's history: Undo there takes back typing, as in any text box.
 * Puck listens on the document and would undo the page instead. React's own listeners sit there too, so this one is on the element.
 */
export function keepUndo(element: HTMLElement | null) {
  const stop = (event: KeyboardEvent) => {
    if ((event.metaKey || event.ctrlKey) && ["z", "y"].includes(event.key.toLowerCase())) event.stopPropagation();
  };
  element?.addEventListener("keydown", stop);
  return () => element?.removeEventListener("keydown", stop);
}
