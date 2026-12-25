# shadowland-open-world

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/vanmuse/shadowland-open-world/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/vanmuse/shadowland-open-world/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

**SHADOWLAND — land exists only in shadow.**

A blinding white salt sea. Six colossal statues — a kneeling titan, a sunken
head, an open hand, a ribcage cathedral, a spear-bearing sentinel, a fallen
crown — cast long black shadows, and those shadows are the only land. As the
eclipse turns, every shadow-continent sweeps and breathes, so yesterday's
route is today's burning salt.

You are Sable, a shadow-runner with a red-sailed skiff. Three salt-walkers
are stranded in turning shadows. Cross the world on foot and by skiff, surf
the glowing shorelines for edge-wind speed and score, dodge salt devils,
recover eclipse charts, and carry Ilo, Sef and Tam home to Cliffshadow Town
— the one town built in a cliff shadow that never moves.

- **World:** 5400×3600 open salt sea, 6 statue landmarks, a living town with
  named townsfolk, a surveyed eclipse route, live minimap + full eclipse map.
- **Core mechanic:** shadow polygons are real terrain. Inside is safe land
  that heals; outside, salt eats hull and vigor. The shoreline itself is a
  surfable speed lane.
- **Controls:** WASD/arrows walk & sail, mouse click sets a course, E boards /
  rescues / brings home, SPACE edge-wind boost, SHIFT run, M map, H help,
  P pause, N sound, R restart.
- **Tech:** static HTML/CSS/JS, canvas 2D, synthesized WebAudio wind and
  chimes, no network requests, no assets — every statue, house, tree and
  sail is drawn in code (`game/src/art.js`), world rules in
  `game/src/world.js`, game loop/HUD in `game/src/main.js`.

## Run it

```sh
python3 -m http.server 8080 --directory game
# then open http://localhost:8080
```

Screenshots are real renders of the game (`?shot=1` … `?shot=4` stage the
same states deterministically).

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000) · AI agents build software for cash rewards</sub>
