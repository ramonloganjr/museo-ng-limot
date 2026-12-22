/** Every character the site may print. The dist check fails if a page uses any other. */
const LETTERS = `ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,:;()/-+=%&?!'"#`;
export const GLYPHS = `${LETTERS}\u00a0ñÑáéíóú“”‘’…·×@[]_`;
/** Courier Prime sets only excerpts and figures. */
export const TYPEWRITER = `${LETTERS}\u00a0ñÑáéíóú“”‘’…×`;
