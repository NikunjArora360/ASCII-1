# ASCII (working title)

Turn any picture or video into beautiful ASCII art, in the browser.

**Status:** the picture engine is built: all 12 styles, PNG and text export. There is no screen design yet. Video and 3D come later.

See [docs/PLAN.md](docs/PLAN.md) for the full vision, plans, pricing and build order.
See [docs/DETAILS.md](docs/DETAILS.md) for everything behind it.

## Using the engine

There is nothing to install or build. It runs in the browser from `src/`.

```js
import { PictureTool, STYLES, CONTROLS } from './src/index.js';

const tool = new PictureTool({ plan: 'free' });
await tool.open(file);                          // a File from an input or a drop
tool.set({ style: 'shape', cols: 140 });        // see CONTROLS for every setting
tool.draw(canvas);                              // show it
tool.previews();                                // the picture in all 12 styles
const { name, blob } = await tool.exportPng();  // or exportText()
```

Errors meant for the user are `PictureError`s with a `code`: `no-picture`, `not-a-picture`, `unreadable`, `limit`, `export`.

| File in `src/` | Job |
|---|---|
| `index.js` | `PictureTool`, the only part a screen needs |
| `styles.js`, `options.js` | The 12 styles and every setting with its limits |
| `load.js`, `sample.js`, `tone.js` | Open a picture, shrink it, balance brightness |
| `pick.js`, `shape.js`, `colour.js` | Choose the character and colour of each cell |
| `convert.js` | Runs the steps above; makes plain text |
| `glyphs.js`, `paint.js` | Draw the result on a canvas |
| `plans.js` | Picture limits and export size per plan |

Browsers only load these files from a web server, not by double-clicking.

Run the tests with `npm test`. The browser test needs Playwright and is skipped without it.
