/** Without a script the browser's own menu still prints the sheet, so the button only appears when it works. */
for (const b of document.querySelectorAll<HTMLButtonElement>('[data-print]')) {
  b.hidden = false;
  b.addEventListener('click', () => print());
}
export {};
