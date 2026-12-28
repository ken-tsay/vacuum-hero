# Vacuum Hero

A game for kids aged 8 to 12. The house is a mess and guests are on their way! Pick a hero and a vacuum, then clean up each room before the clock runs out.

![Cleaning the outdoor playground](docs/playground.png)

![Choosing a mission](docs/missions.png)

## Play it

**In a browser, on any computer or phone:** the live version is at https://vacuum-hero-three.vercel.app. It is protected by a Vercel login, so you need the family link to play it.

**On your own computer:** download this repository, then double-click `Vacuum Hero.html`. The whole game is in that one file, and it needs no internet.

```bash
git clone https://github.com/ken-tsay/vacuum-hero.git
cd vacuum-hero
open "Vacuum Hero.html"
```

To run the game from its source files instead, open `index.html`. Those pages load the files in `js/` and `style.css` directly, so you don't need to pack anything first.

## Two ways to play

- **Map mode** lets you pick any room in the house and how hard it is.
- **Mission mode** has three missions, unlocked in order:
  1. Daddy's room (easy)
  2. The outdoor playground (medium). Finishing mission 1 wins a robot vacuum, Bip.
  3. The space ship (hard). Finishing mission 2 wins a second robot, Bop.

Robots scrub the dirty floor on their own but never pick up messes. Those are still your job.

Win a room by cleaning every mess before the clock runs out, then beat the Dust Bunny King. Stand on the blue pad to recharge. Eight stars in total unlock the Moon base in Map mode.

## Controls

On a computer:

| Key | What it does |
| --- | --- |
| Arrow keys or W A S D | Walk |
| Hold F or J (or the mouse button) | Vacuum |
| Space | Jump. Land on toys, pets or Mom to clear them away |
| Esc or P | Pause |

On a phone or tablet:

- Slide your left thumb anywhere on the left side to walk.
- Hold the yellow **Vacuum** button to clean.
- Tap the green **Jump** button to jump and stomp. A finger can slide from Vacuum to Jump and keep the vacuum running.
- The game works held upright or sideways.

## File structure

```
Vacuum Hero.html   The whole game in one file. Created by tools/build.py. Share this one.
index.html         The menus and screens. Loads the files in js/ and style.css.
style.css          Colours, layout and the phone layouts.
js/data.js         All the numbers and names: heroes, vacuums, messes, rooms,
                   difficulty, missions and robots.
js/art.js          Everything you see is drawn in code here: heroes, furniture,
                   messes, toys, pets and robots.
js/game.js         The rules: walking, vacuuming, stomping, the clock and the
                   scoring.
js/ui.js           Menus, the keyboard, touch controls and the mission screens.
js/scenes.js       The short animated films after each mission and each robot.
js/audio.js        The music and sound effects, all made with code. No sound files.
tools/build.py     Packs index.html, style.css and js/ into Vacuum Hero.html.
tools/playtest.js  A robot player for checking that a change is still fair.
docs/              Screenshots for this README.
```

## Changing the game

Most changes are in `js/data.js`. Change a number there, then see it in the game.

After changing `index.html`, `style.css` or any file in `js/`, run this to update `Vacuum Hero.html`:

```bash
python3 tools/build.py
```

To test a change, open `Vacuum Hero.html` again. To check the difficulty of a mission, paste `tools/playtest.js` into the browser console on the title screen and follow the instructions at the top of that file.

Stars and settings are saved in the browser on this computer.
