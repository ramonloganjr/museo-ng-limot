# Briefs for the illustrator

Three drawings are waiting for a Filipino illustrator. Until then the site shows simple drawings made by code, and says so under each one in the room: *"Pansamantalang guhit. Hinihintay ang ilustrador."*

## For every piece

- One ink, drawn by hand: carbon-paper blue `#2B4BA0` on paper `#F7F8F5`. No grey, no gradient, no shading by computer.
- It must still read when printed at 24% strength, because the ink fades and returns.
- No real person, not even a hint. No real place, logo, party colour, or official seal.
- No generated images, and no tracing of someone else's photo or drawing.
- Deliver as SVG with clean paths, under 40 KB each, plus a scan of the original. Credit and fee are agreed in writing, and the credit appears on the page.

## 1. The coin

**Where:** lobby, first scene of the room, and share cards. **Now:** `src/art/coin.ts`

An imagined one-peso coin, engraved like old money: rings, fine lines, and a large 1. It must **not** copy a real coin or banknote. Ask Bangko Sentral ng Pilipinas about its rules on images of money before publishing.

The coin is also a chart. It is cut into wedges whose sizes come from the records, so any wedge must look like part of the coin on its own. Centre at 0,0 and radius 100.

## 2. The address with nothing there

**Where:** the fake NGO scene. **Now:** `vacantLot()` in `src/art/drawings.ts`

The registered address of the foundation: grass, four stakes, a sagging string, and the dashed outline of a building that was never built. Quiet, not spooky. Very wide, 1200 by 322, and it runs off both edges of the page.

## 3. The seedling

**Where:** the farm scene. **Now:** `SEEDLING` in `src/art/drawings.ts`

One rice seedling, seen from the side. It repeats in a grid where each plant is a share of the money, so it must read at 12 pixels wide. This one is a chart, so it carries no placeholder note.

## Also needed: real paper

The site has no paper texture today, and a fake one was not added. Please scan these at 600 dpi, flat, with even light and nothing written on them:

1. Blank legal-size bond paper, new and old
2. A used sheet of blue carbon paper
3. Stamp-pad ink: a full print, a dry print, and a double print
4. A manila folder, inside and out, with its tab
5. Blank thermal receipt paper, fresh and faded
