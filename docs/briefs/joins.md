# Joins: how the stations make one world

The whole night is **one giant staircase of terraces**, going down to the right. The opening stands on the first terrace. The well is cut into the cliff at its right end, open to us like a doll's house, about a hundred units deep. From the bottom of the well the marble rolls out onto the plain, where each station stands on its own terrace, a little lower than the one before. **Aqueducts** carry the marble from terrace to terrace.

## Measures
- A doorway is 1 wide and 2 high. The letters are 13 to 30 high. The marble's radius is 0.95 (`RADIUS` in `src/engine/track.ts`); always import it.
- x goes right, y up, z towards us.
- **One viewpoint for the whole world: yaw 25, pitch 17,** through a very long lens. Every building shows its front (z), its right side (x) and its top, in three clean tones. You may turn a little for a good reason (yaw 15 to 32, pitch 10 to 24), slowly.
- The light stands **behind** the buildings and crosses from left to right through the night, so shadows fall towards us onto the ground and move like a sundial's. Leave clear ground in front of your instrument: that is where its shadow lies, and it is part of the picture.
- A shadow can be drawn cleaner than life: give a building a thin stand-in on the `CASTS` layer only (see `SEEN` and `THROWS` in `src/stations/opening/Scene.tsx`).

## The marble's track
- `path[0]` is where the marble comes in. Your station is placed so that this point is exactly where the last station let it go. Use `[0, 0, 0]` for it.
- **You draw the way in:** an aqueduct (`mason.aqueduct`) from `[0, 0, 0]` going right, at least 45 units long and dropping 10 to 16 units on the way, before your first building.
- **You draw the way out:** a straight channel on a low wall going right, at least 12 units, ending at the right edge of your terrace, the marble moving right at an easy speed and about 3 units above your floor. Your last path point is that edge.
- Channel: `radius: RADIUS`, paint `sandstone`. Same everywhere, so nobody sees a seam.
- Build the path with `Track`: `hop` and `land` for things that give way (sink the same thing with `sink()`), `roll` for channels, `touch` for a note without a landing. Spread `...track.done()` into the station: path, pace, notes, rolls and seconds come together.
- Time: 12 to 20 seconds for a small station, up to 60 for the well.

## The ground
Use `<Terrace from to y front />` from `src/engine/Building.tsx`. Its top has the colour of the plain behind it, so it seems to run to the horizon. Your floor is about 18 to 24 units below your inlet. **Keep `back` close behind your buildings** (about 10 units): shadows fall forwards, the plain behind has the same colour, and a deep terrace would stand like a dark wall beside the next, lower station. Don't use endless floors: they would hide the stations below.

## The camera
- First camera key at 0.10 or later, last key at 0.92 or earlier (the well: 0.04 and 0.97). The engine glides between your neighbour's last key and your first one and follows the marble on the way. Two keys at the same moment would make a jump.
- `fit` says how much of the world must fit into the part of the screen the words leave free, `words` says which side they are on. Check both layouts.
- `horizon` between 0.45 and 0.65 on a laptop and 0.3 and 0.45 on a phone when sky shows; 0 means no sky, only ground colour. It must not jump between your keys.

## The words
Words stand still while the marble crosses their stretch of the path. A slanted edge of light brings them in and a shadow takes them away; the scroll driver does this for every `Beat`. So words never slide over the picture, and each block can sit exactly where your composition has room for it: over calm sky, on the ground in front, or on a wall. Position them inside the beat with your own CSS file, for wide and tall screens.
- Put `Hotspot`s and `Pin`s next to a `Beat`, not inside it.
- Colour: `var(--text)` follows the sky (pale until dawn, dark after). Between 0.76 and 0.88 of the night the sky is halfway and no colour is safe on it: put words on something solid there (`.slab`).
- Mark blocks of words that stand on the sky with `data-quiet`, so the stars behind them step back.

## Neighbours
At both ends of your station the neighbour is loaded too. Your buildings stay at least 45 units to the right of your inlet and 12 to the left of your outlet, so nobody stands in anybody's picture.

## The grains
Where they come from is your neighbour's last formation. Default timing: they leave at 0 and have arrived at 0.35. Give `formations` your own timing if your instrument needs them later. Keep a quarter to a third of them as stars (`w = 1`) while the sky shows.
