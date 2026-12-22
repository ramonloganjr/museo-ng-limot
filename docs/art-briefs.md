# Briefs for the illustrator

Eight drawings are waiting for a Filipino illustrator. Until then the site shows simple drawings made by code, and says so under each one in the room: *"Pansamantalang guhit. Hinihintay ang ilustrador."*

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

## 4. The river, the wall, and the village

**Where:** every page of Ikaw ang Engineer, and its share card. **Now:** `src/art/flood.ts`

A cut through the ground: a river between its banks, a flood wall, three houses, and a coconut palm. It is also a chart. The wall, the river, and the water in the village are drawn to one scale from the numbers of the page, and the script moves them, so the artist draws the houses, the palm, the banks, and the texture of the water and concrete. The outlines of the wall and the water surface stay in code. The middle 600 of 1440 units is all a phone shows. No people, and no body in the water.

## 5. The buildings that were never built

**Where:** Ang Hindi Naitayo. **Now:** `src/art/buildings.ts`

A classroom, a health centre, and a well with a pump. Each fits a square, is repeated up to a few hundred times, and must read at 20 pixels. Dashed lines only, because none of them exists.

## 6. The work of people who did not look away

**Where:** Bulwagan ng Tapang. **Now:** `src/art/deeds.ts`

Four small things: an empty chair, a signed page, a sealed box, and a time card. Each is repeated up to 600 times, one for every thing the person counted, so it must read at 12 pixels wide. **No portraits and no silhouettes of people.** Most of those honoured there must not be recognised.

## 7. The flood line

**Where:** Boses ng Baha. **Now:** `src/art/waterline.ts`

The surface of each band of water is the loudness of its recording, so the line itself stays in code. What is needed is the texture under it: mud, rain on the surface, and the stain a flood leaves on a wall. The title is read through the first band, so that texture must stay light.

## 8. The service window

**Where:** Tanong sa Museo, and its share card. **Now:** CSS, with the holes drawn in code

The glass, the speaking holes, the slot, and the wooden counter of a records office. A Filipino who has queued for a document should know it at once. No seal, no portrait on the wall, and no real office.
