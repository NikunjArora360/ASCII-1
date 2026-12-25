# Full details

Everything discussed during planning that sits behind [PLAN.md](PLAN.md). If the two disagree, PLAN.md wins.
Prices and percentages are estimates that were not checked against live sources.

## 1. How hard is the ASCII tool?

"Perfect" conversion is impossible, because characters cannot hold all the detail in a video. It can look very good.

| Level | Difficulty | What it does |
|---|---|---|
| Basic | Easy, roughly 50 lines of code | Shrinks each frame and swaps each pixel for a character by brightness |
| Good | Medium | Adds colour, sound, smooth playback and MP4 export |
| Excellent | Hard | Picks characters by shape, reduces flicker, runs in real time |

Hard parts:

- **Detail:** more characters look sharper, but each gets smaller and harder to read.
- **Flicker:** characters can jump between frames even when the scene barely moves.
- **Speed:** long or high-resolution videos need optimized code, often using the graphics card.
- **Difficult footage:** dark, busy or low-contrast video looks worse. Faces, cartoons and bold shapes look best.

FFmpeg is free and opens almost every video format. A desktop version could bundle it, subject to its license terms.

## 2. Style groups

| Group | Styles |
|---|---|
| By brightness | Classic, Detailed, Blocks, Dots |
| By shape | Outline, Shape match |
| High detail | Braille, Half blocks |
| Themed | Binary, Matrix, Your own word, Emoji |

## 3. Why this pricing

- Conversion runs on the user's device, so extra users cost almost nothing. That is why one-time prices work.
- Free pictures bring people in, because many free ASCII converters already exist.
- Video is what creators are most likely to pay for.
- Most people will use the tool occasionally, so a subscription would be a hard sell.
- 15 seconds of free video is enough for a social clip but leaves a reason to upgrade.

After payment fees, a $19 sale leaves about $17.50 and a $39 sale about $36.

**Rough revenue guess:** if 1,000 people try it and 1-2% buy Pro, that is 10-20 sales, or about $175-350. Finding users will be harder than choosing the price.

### How the pricing evolved

1. First idea: Free with a watermark and short clips, plus Pro at $19 once.
2. Owner removed watermarks everywhere, set a 20-picture free limit, and added a $39 plan.
3. Living ASCII was the $39 feature. Owner moved it into the $19 plan and asked for something bigger at $39.
4. ASCII Worlds became the $39 feature.
5. Owner added 3D mode and text-based AI video editing to $39, and a future $99 plan with many credits.
6. Proposed split: text edits that control our own tool stay in $39; edits that generate new video content go in $99.

## 4. Text editing: two kinds

| | Example | Cost to us |
|---|---|---|
| Smart edits | "Make it Matrix style, zoom in slowly, cut the first 3 seconds, explode at the end" | Usually under a cent |
| AI-generated edits | "Turn the man into a robot, change the street to Mars" | Roughly $1-5 per 10-second clip |

At that estimate, about 7-36 generated edits would use up a whole $39 sale. That is why they need credits.

## 5. Living ASCII

- Characters scatter, ripple or glow under the mouse or a finger.
- The picture builds itself letter by letter on scroll.
- Characters move with music or a microphone.
- The user copies one piece of code into their site.

The individual effects already exist and are built by hand. The new part would be letting anyone make one from their own video without coding. A designer could use it on a client's homepage.

## 6. ASCII Worlds

Example: drop in a video of someone dancing. The tool works out what is near and far, then rebuilds it from thousands of floating characters in 3D.

- Move the camera around, zoom in, or fly through the letters.
- Ready-made shots: orbit, slow push-in, explode into letters and reform.
- Export as video, or embed on a website where visitors can look around.

Limits: small to medium camera moves look best, and a full spin shows gaps. Scattering letters into the gaps can make them look intentional. Depth may flicker between frames, and older computers will be slow. This is the riskiest feature, so test it with one photo first.

## 7. Web page or desktop app

Web first. A desktop version later would cost roughly:

| Item | Cost | Notes |
|---|---|---|
| Apple Developer Program | $99/year | For Mac apps that open without a security block |
| Windows code signing | $100-500/year, or about $10/month through Microsoft's signing service | Avoids the "unknown publisher" warning |
| Domain | $10-15/year | Optional |
| Hosting downloads | $0 | For example GitHub Releases |
| Auto-updates | $0 | Possible with free hosting |
| Linux packages | $0 | No signing fee |
| Build tools (Electron, Tauri) | $0 | Open source |

Cheapest: about $10-15/year, unsigned and with warnings. Mac and Windows, signed: about $220-650/year.

## 8. Future idea: 3D character tool

A separate product. The user gives a character reference, gets a 3D bubble-style version, then creates a scene with code blocks or by typing a prompt.

Owner's reference: https://x.com/tranmautritam/status/2027022203708207363 (its content has not been reviewed).

Flow:

1. Upload a character picture.
2. The tool turns it into a soft, bubbly 3D model.
3. Snap blocks together (`walk to tree`, `wave`, `jump`) or type "he walks to the tree and waves".
4. Watch the scene, adjust it, export a video.

The prompt creates the same blocks the user can edit by hand, so a mistake means fixing one block, not starting over.

| Part | Difficulty | How |
|---|---|---|
| Code blocks | Easy to medium | Google's Blockly, free |
| 3D scene in the browser | Medium | Three.js, free |
| Prompt to blocks | Medium | An AI model picks from a list of actions |
| Picture to 3D model | Hard | Pay for an existing service |
| Adding a skeleton | Hard | Auto-rigging tools; human-like shapes work best |
| New movements from text | Very hard | Start with ready-made animations |

First version: one ready-made character, about 10 movements, blocks and a prompt box. Add picture uploads later.
Each AI generation costs money, so it needs a subscription or credits.

## 9. Not done yet

- Competitor research, for ASCII tools and for ASCII in 3D
- Checking live prices for everything marked as an estimate
- Testing 4K, 30-minute videos and on-device depth
- Choosing a product name
