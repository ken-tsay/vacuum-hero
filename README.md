# Vacuum Hero

Double-click `Vacuum Hero.html` to play. The whole game is in that one file, so you can copy it to another computer. It needs no internet.

On a computer, play with the keyboard:

| Key | What it does |
| --- | --- |
| Arrow keys or W A S D | Walk |
| Hold F or J (or the mouse button) | Vacuum |
| Space | Jump. Land on toys, pets or Mom to clear them away |
| Esc or P | Pause |

On a phone or tablet, slide your left thumb to walk, hold Vacuum to clean and tap Jump to stomp. It works upright or sideways.

Win a room by cleaning every mess before the clock runs out, then beat the Dust Bunny King.
Stand on the blue pad to recharge. Eight stars in total unlock the Moon base.

## Changing the game

The playable file is packed from `index.html`, `style.css` and `js/`. After a change, run `python3 tools/build.py` to pack it again.

Names, vacuum power, battery use, room layouts, mess and difficulty are all in `js/data.js`.
The music is in `js/audio.js`, the drawings in `js/art.js`, the rules in `js/game.js` and the menus in `js/ui.js`.
`tools/playtest.js` is a robot player for checking that a change is still fair.

Stars and settings are saved in the browser on this computer.
