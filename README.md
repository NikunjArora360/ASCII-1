# ASCII (working title)

Turn any picture or video into beautiful ASCII art, in the browser.

**Status:** the picture engine is built: 46 styles in 4 groups, a custom style, 30 templates, PNG and text export. There is no screen design yet. Video and 3D come later.

See [docs/PLAN.md](docs/PLAN.md) for the full vision, plans, pricing and build order.
See [docs/DETAILS.md](docs/DETAILS.md) for everything behind it.

## Using the engine

There is nothing to install or build. It runs in the browser from `src/`.

```js
import { PictureTool, STYLES, GROUPS, TEMPLATES, THEMES, CONTROLS } from './src/index.js';

const tool = new PictureTool({ plan: 'free' });  // free, pro or studio
await tool.open(file);                           // a File from an input or a drop
tool.applyTemplate('newsprint');                 // a finished look, or:
tool.set({ style: 'poster', cols: 140, ...THEMES.sky.options }); // see CONTROLS for every setting
tool.set({ style: 'custom', custom: '🔥💧' });    // the user's own text or emoji
tool.draw(canvas);                               // show it
tool.previews('ascii');                          // the picture in every style of a group
tool.templatePreviews('Poster');                 // the picture in every template of a group
const { name, blob } = await tool.exportPng();   // or exportText()
```

Errors meant for the user are `PictureError`s with a `code`: `no-picture`, `not-a-picture`, `unreadable`, `limit`, `upgrade`, `export`.

| File in `src/` | Job |
|---|---|
| `index.js` | `PictureTool`, the only part a screen needs |
| `styles.js`, `templates.js` | Every style and template. Add new ones here |
| `options.js` | Every setting with its limits, and the colour themes |
| `load.js`, `sample.js`, `tone.js` | Open a picture, shrink it, prepare light and detail, clear the background |
| `pick.js`, `shape.js`, `colour.js` | Choose the character and colour of each cell |
| `convert.js` | Runs the steps above; makes plain text |
| `glyphs.js`, `paint.js` | Measure fonts and emoji, draw the result on a canvas |
| `plans.js` | What each plan allows |

Browsers only load these files from a web server, not by double-clicking.

Run the tests with `npm test`. The browser test needs Playwright and is skipped without it.
