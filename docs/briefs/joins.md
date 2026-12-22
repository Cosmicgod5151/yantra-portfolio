# Joins: how the stations make one world

The whole night is **one giant staircase of terraces**, going down to the right. The opening stands on the first terrace. The well is cut into its cliff, open to us like a doll's house, a hundred units deep. From the bottom of the well the marble rolls out onto the plain, where each station stands on its own terrace, a little lower than the one before. **Aqueducts** carry the marble from terrace to terrace.

Units: 1 unit is about the height of a small doorway. The marble's radius is 0.62. x goes right, y up, z towards us.

## The marble's track
- `path[0]` is where the marble comes in. Your station is placed so that this point is exactly where the last station let it go. Use `[0, 0, 0]` for it: it makes the rest easy.
- **You draw the way in:** an aqueduct (`mason.aqueduct`) from `[0, 0, 0]` going right, at least 45 units long and dropping 10 to 16 units on the way, before your first building.
- **You draw the way out:** a straight channel on the ground going right, at least 12 units, ending at the right edge of your terrace, marble moving right at an easy speed. Your last path point is that edge, 1 to 3 units above your floor.
- Channel: `radius: 0.62`, paint `sandstone`. Same everywhere, so nobody sees a seam.
- Build the path with `Track` and spread `...track.done()` into the station: path, pace, notes, rolls and seconds come together.
- Leave the marble time: 12 to 20 seconds for a small station, up to 60 for the well.

## The ground
Use `<Terrace from to y front />` from `src/engine/Building.tsx`. Its top has the colour of the plain behind it, so it seems to run to the horizon. Your floor is about 18 to 24 units below your inlet. Don't use endless floors: they would hide the stations below.

## The camera
- First camera key at 0.10 or later, last key at 0.92 or earlier. The engine glides between your neighbour's last key and your first one and follows the marble on the way. Two keys at the same moment would make a jump.
- Keep yaw between -25 and 25 and pitch between 4 and 16, so gliding from one to the next never swings. The well may look down more.
- `fit` says how much of the world must fit into the part of the screen the words leave free. Check it on both layouts.
- `horizon` around 0.74 to 0.84 when sky shows. It must not jump between your keys.

## Neighbours
At both ends of your station the neighbour is loaded too. Your buildings stay at least 45 units to the right of your inlet and 12 to the left of your outlet, so nobody stands in anybody's picture.

## The grains
Where they come from is your neighbour's last formation. Default timing: they leave at 0 and have arrived at 0.35. Give `formations` your own timing if your instrument needs them later.
