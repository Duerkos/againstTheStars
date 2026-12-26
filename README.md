# Against the Stars

An incremental game about settling planets: plan a colony, then give it one year, about 25 seconds, to stand on its own. Plain JavaScript, no build step, no dependencies.

Before each **landing** there is no clock. You see what the world demands, settle an encounter, pick blueprints and a doctrine, spend a fixed budget of **matter** on buildings, and split the crew. Then the first year runs by itself: output snowballs, more colonists land, storms pass, and you use a few commands. If the colony is **self-sustaining** by day 365 the world is yours. If not, everyone leaves and the planet is abandoned. What you bring home feeds the **outer game**: the Ark, the Conservatory, the sector map and 20 depths, each adding a rule that stays for good.

**Play it: https://duerkos.github.io/againstTheStars/**

## Play it locally

```
npm start        # then open http://localhost:8080
```

Any static file server works. Opening `index.html` straight from disk does not, because browsers block JavaScript modules there.

## Put it on GitHub Pages

In the repository: **Settings, Pages, Build and deployment**. Source: **Deploy from a branch**. Branch: **main**, folder **/ (root)**. Save. There is nothing to build.

## Where things are

| File | What it holds |
| --- | --- |
| `js/data.js` | All content: buildings, technologies, doctrines, worlds, events, depths, prices |
| `js/engine.js` | The rules of one landing, without any interface code |
| `js/meta.js` | Everything that outlives a landing: map, rewards, permanent upgrades |
| `js/landing.js`, `js/home.js` | The two sets of screens |
| `js/scene.js` | The animated skyline |
| `js/view.js` | Number formatting, icons and the small DOM patcher |
| `tools/sim.mjs` | A bot that plays whole careers, used for balancing |

## Balancing

```
npm run sim      # one bot career, one line per landing
node tools/sim.mjs 1 --skill=0   # the same for a player who buys at random and ignores the forecast
npm test         # rules, saves, content checks, and first-landing length
```

The main knobs are at the top of `js/engine.js`: `SCALE` (how much harder each depth is), `YEAR` (its length in seconds), `MATTER` (the building budget), `GROWTH`, `EPOCH_COST` and `DEMAND`.

The IBM Plex fonts in `fonts/` are under the SIL Open Font License.
