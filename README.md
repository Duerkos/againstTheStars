# Against the Stars

An incremental game about settling planets: make a plan, press Run, and watch it grow for two or three minutes. Plain JavaScript, no build step, no dependencies.

Before each **landing** there is no clock. You see what the world asks for and when its storms come, settle an encounter, pick blueprints and a doctrine, and decide how workers and buildings are split. Then the colony builds itself while **threat** rises, and you juggle a few commands and shift the split. Meet every demand before threat fills and the world is yours; make far more than it asked for and it pays better. What you bring home feeds the **outer game**: the Ark, the Conservatory, the sector map and 20 depths, each adding a rule that stays for good.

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
node tools/sim.mjs 1 --skill=0   # the same for a player who never touches the defaults
npm test         # rules, saves, content checks, and first-landing length
```

The main knobs are at the top of `js/engine.js`: `SCALE` (how much harder each depth is), `LENGTH` (how long threat takes to fill), `COST`, `EPOCH_COST` and `DEMAND`.

The IBM Plex fonts in `fonts/` are under the SIL Open Font License.
