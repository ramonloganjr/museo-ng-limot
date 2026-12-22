/**
 * Two small courtesies that need the open page of the story: "skip to content" must not close it,
 * and the other language must open at the same page. Nothing is stored.
 */
const leaf = () => document.querySelector<HTMLElement>('.leaf:target');
const other = document.querySelector<HTMLAnchorElement>('.top a[hreflang]');
document.querySelector('.skip')?.addEventListener('click', (e) => {
  const open = leaf();
  if (!open) return;
  e.preventDefault();
  open.focus();
});
const follow = () => { if (other) other.hash = leaf()?.id ?? ''; };
addEventListener('hashchange', follow);
follow();
export {};
