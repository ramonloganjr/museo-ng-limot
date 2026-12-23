# Three design directions

Each board shows the lobby (top) and one room (bottom) at 1440px and 360px. They are kept as a record of how the first design was chosen. The design in use today is in [system.md](system.md), and [decision 0005](../decisions/0005-one-quiet-system.md) says why it changed.

## A. Aparador (the filing drawer)
![Direction A](directions/a.png)

- **Works:** Folder tabs are real navigation, and the paperwork is instantly familiar.
- **Fails:** The folder is a frame around the fact, not a way to understand it. Take the text away and it is a tidy card on a yellow page. The room becomes a sidebar with stacked boxes, close to an admin panel. Weak on the swap test.

## B. Resibo (the endless receipt)
![Direction B](directions/b.png)

- **Works:** The clearest arithmetic of the three. The peso shrinks line by line and it is very light to load.
- **Fails:** At 1440px it is a phone layout in an empty field. Lobby and room share one skeleton, which section 5 forbids. A receipt works for one scene, not for a museum.

## C. Punit na piso (the torn peso)
![Direction C](directions/c.png)

- **Works:** The drawing is the data. Eleven percent of the coin has ink because eleven centavos arrived, and the manila strip in the room is as wide as the balance left. It commits to scale and holds up at both sizes.
- **Fails:** The headline crosses the engraved rim, which hurts reading. Words set too close at the condensed width. The action looks like an ordinary button.

## Choice: C

C is the only direction where the layout itself tells the visitor what happened, so the page still says something true before a word is read. It gives every room its own skeleton, because the shape comes from that room's records and not from a shared frame. It also survives the swap test at once: no software startup can use a coin with 89 percent of its ink missing.

**Carried over:** A's staggered tabs become the site navigation, and B's receipt becomes scene 5.

**Fixes before building:** Keep text off the engraving at every width, open up the word spacing, and turn the action into a real folder tab joined to the edge of the sheet.
