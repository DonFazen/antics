<div align="center">

<img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/logo.svg" width="84" alt="antics logo">

# antics

**Components for the moments your app forgets.**

112 tiny, playful React components for festivals, downtime, waiting, wins and easter eggs.<br>
Snow piles up on *your* prompt box. Confetti lands on *your* buttons.

<a href="https://github.com/sumithprabhu/antics"><img alt="npm: coming soon" src="https://img.shields.io/badge/npm-coming%20soon-ffd166?style=flat-square&labelColor=0b0d12"></a> <a href="https://github.com/sumithprabhu/antics/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/sumithprabhu/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a> <a href="https://github.com/sumithprabhu/antics/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/sumithprabhu/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a> <a href="https://github.com/sumithprabhu/antics/blob/main/LICENSE"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-7ee2a8?style=flat-square&labelColor=0b0d12"></a>
<br>
<a href="#components"><img alt="components 112" src="https://img.shields.io/badge/components-112-ffd166?style=flat-square&labelColor=0b0d12"></a> <a href="https://react.dev"><img alt="React 18+" src="https://img.shields.io/badge/React-18+-61dafb?style=flat-square&labelColor=0b0d12&logo=react"></a> <a href="https://www.typescriptlang.org"><img alt="TypeScript included" src="https://img.shields.io/badge/TypeScript-included-3178c6?style=flat-square&labelColor=0b0d12&logo=typescript"></a> <a href="https://github.com/sumithprabhu/antics"><img alt="dependencies 0" src="https://img.shields.io/badge/dependencies-0-7ee2a8?style=flat-square&labelColor=0b0d12"></a> <a href="https://github.com/sumithprabhu/antics/blob/main/CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-7ee2a8?style=flat-square&labelColor=0b0d12"></a>

<!-- Once published to npm, replace the "npm: coming soon" badge with these live ones:
<a href="https://www.npmjs.com/package/antics"><img alt="npm version" src="https://img.shields.io/npm/v/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a> <a href="https://www.npmjs.com/package/antics"><img alt="npm downloads" src="https://img.shields.io/npm/dm/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a>
-->

[Quick start](#quick-start) · [Components](#components) · [Props](#props) · [Contributing](#contributing)

<br>

<img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/snow-pile.gif" width="760" alt="Snow landing on a prompt box, rolled into balls and stacked into a snowman">

<sub><b>Snow Pile</b>: roll the snow into balls, then stack them into a snowman.</sub>

</div>

## Why antics?

- **It plays with your real UI.** Components wrap the elements you already have, or react to the cursor, typing and scrolling.
- **They are toys, not animations.** Roll it, pop it, flick it, scratch it, knock it over.
- **It stays out of the way.** Wrapped elements keep their clicks, focus and typing.
- **It turns up on time.** Give a component `from` and `to` dates and it appears every year, then removes itself.
- **It respects people.** Each component has a calmer version for `prefers-reduced-motion`.
- **It stays small.** No dependencies besides React, no image or audio files, and 5 kB gzipped at most per component.

<table>
<tr>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/confetti-lands-on-ui.gif" alt="Confetti That Lands demo"><br><b>Confetti That Lands</b><br><sub>lands on your buttons</sub></td>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/scratch-card-reveal.gif" alt="Scratch to Reveal demo"><br><b>Scratch to Reveal</b><br><sub>scratch off the foil</sub></td>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/grid-snake-game.gif" alt="Grid Snake Game demo"><br><b>Grid Snake Game</b><br><sub>type "snake" on a heatmap</sub></td>
</tr>
<tr>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/logo-tap-gravity.gif" alt="Logo Tap Gravity demo"><br><b>Logo Tap Gravity</b><br><sub>click the logo five times</sub></td>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/domino-topple-text.gif" alt="Domino Topple Text demo"><br><b>Domino Topple Text</b><br><sub>push a letter over</sub></td>
<td width="33%" align="center"><img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/ripple-pond-click.gif" alt="Pond Ripple Click demo"><br><b>Pond Ripple Click</b><br><sub>every click makes waves</sub></td>
</tr>
</table>

## Quick start

> [!NOTE]
> The first npm release is on its way. Until then, [run it from source](#develop).

```bash
npm install antics
```

Wrap the element you want it to play on:

```tsx
import { SnowPile } from 'antics/snow-pile'

export function Composer() {
  return (
    // Runs every year from 15 Dec to 5 Jan, then removes itself.
    <SnowPile from="12-15" to="01-05">
      <PromptBox />
    </SnowPile>
  )
}
```

Import one component at a time, as above, or from the root with `import { SnowPile } from 'antics'`. Both are tree-shakeable.

## Components

112 components in 8 categories, organised by when you would use them. Open a category to see what is inside.

<details open>
<summary><b>Seasons & weather</b> (14): Snow, leaves, fog and fireflies that land on your UI.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Aurora Ribbon Header](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/aurora-ribbon-header) | `antics/aurora-ribbon-header` | Soft aurora curtains rise from behind a header or prompt box and drift on their own. |
| [Beach Ball Bounce](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/beach-ball-bounce) | `antics/beach-ball-bounce` | A beach ball drops in and bounces on the top edge of whatever you wrap, off the sides and back. |
| [Bird Perch Navbar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bird-perch-navbar) | `antics/bird-perch-navbar` | Small birds perch along the top edge of a navbar or card, hopping, turning and pecking. |
| [Bud Bloom Checkbox](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bud-bloom-checkbox) | `antics/bud-bloom-checkbox` | Every checkbox in the list you wrap grows a small bud on its top edge. |
| [Candle Burn Session](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/candle-burn-session) | `antics/candle-burn-session` | A candle stands on the corner of an input or card for late-night sessions. |
| [Firefly Cup Gather](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/firefly-cup-gather) | `antics/firefly-cup-gather` | Fireflies drift around the element you wrap, their blinks slowly falling into loose sync. |
| [Flytrap Snap Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/flytrap-snap-corner) | `antics/flytrap-snap-corner` | A flytrap grows on a top corner of a card and turns its jaws toward a fly buzzing overhead. |
| [Leaf Pile Dive](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/leaf-pile-dive) | `antics/leaf-pile-dive` | Autumn leaves flutter down inside a sidebar or card and heap up in a bottom corner. |
| [Navbar Icicle Row](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-icicle-row) | `antics/navbar-icicle-row` | Icicles hang from the bottom edge of your navbar and slowly lengthen, dripping as they grow. |
| [Pinwheel Spin Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pinwheel-spin-corner) | `antics/pinwheel-spin-corner` | Paper pinwheels stand on the top corners of a card. |
| [Skipping Stone Flick](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skipping-stone-flick) | `antics/skipping-stone-flick` | A strip of still water sits on a divider or along the top of a footer. |
| [Snow Pile](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/snow-pile) | `antics/snow-pile` | Snow falls and piles up along the top edge of whatever you wrap. |
| [Storm Cloud Drag](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/storm-cloud-drag) | `antics/storm-cloud-drag` | A small grey cloud floats inside the area you wrap. |
| [Wipe Foggy Pane](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wipe-foggy-pane) | `antics/wipe-foggy-pane` | A card, image or hero panel mists over like a cold window. |

</details>

<details>
<summary><b>Asian festivals</b> (14): Diwali, Holi, Lunar New Year, Sankranti and more.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Bo Bing Dice Bowl](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bo-bing-dice-bowl) | `antics/bo-bing-dice-bowl` | A porcelain bowl with six dice sits on the top edge of whatever you wrap. |
| [Diya Row on the Ledge](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/diya-row-ledge) | `antics/diya-row-ledge` | A row of clay diyas sits along the top edge of whatever you wrap. |
| [Firecracker String](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/firecracker-string-pop) | `antics/firecracker-string-pop` | A string of red firecrackers hangs down the side of whatever you wrap. |
| [Kash Grass Footer](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/kash-grass-footer) | `antics/kash-grass-footer` | Feathery white kash grass, the sign of Bengali autumn, grows along the top edge of a footer or card and sways in a light breeze. |
| [Lotus Breath Bloom](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/lotus-breath-bloom) | `antics/lotus-breath-bloom` | A closed lotus bud rests on a lily pad at the bottom edge of a text area. |
| [Mirror-work Border](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mirrorwork-glint-border) | `antics/mirrorwork-glint-border` | An embroidered border of tiny abhla mirrors runs around whatever you wrap. |
| [Oonjal Swing](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/oonjal-swing-badge) | `antics/oonjal-swing-badge` | A flower-decked plank swing, the oonjal of Onam, hangs on two garlanded ropes under a navbar or card with a badge seated on it. |
| [Patang and Firki](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/patang-firki-tether) | `antics/patang-firki-tether` | A paper kite and its string spool sit docked on top of a button. |
| [Petal Catch](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sakura-petal-catch) | `antics/sakura-petal-catch` | Cherry petals drift down past whatever you wrap. |
| [Pongal Pot Boil-over](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pongal-pot-boilover) | `antics/pongal-pot-boilover` | A decorated clay pot sits on the top edge of a progress bar or its card. |
| [River of Stars Link](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/star-river-link) | `antics/star-river-link` | A strip of night sky sits above a header, with a bright star at each end and the river of stars between them. |
| [Sky Lantern Release](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/khom-loi-release) | `antics/khom-loi-release` | A limp paper sky lantern waits on top of a button. |
| [Tuho Arrow Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tuho-arrow-pot) | `antics/tuho-arrow-pot` | A narrow-necked bronze pot stands at one end of the top edge of whatever you wrap and a blunt arrow waits at the other. |
| [Typing Colour Puffs](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/holi-typing-puffs) | `antics/holi-typing-puffs` | Every keystroke in the wrapped text box puffs gulal powder out of the caret, with a new colour for each word. |

</details>

<details>
<summary><b>Holidays</b> (14): Christmas, Halloween, New Year and the rest of the calendar.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Advent Door Grid](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/advent-door-grid) | `antics/advent-door-grid` | A grid of numbered cardboard doors. |
| [Clover Patch Hunt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/clover-patch-hunt) | `antics/clover-patch-hunt` | A patch of shamrocks sprouts along the bottom edge of a card and parts as the cursor brushes through it. |
| [Cork Pop Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cork-pop-button) | `antics/cork-pop-button` | A wired cork sits in a foil neck on top of your button. |
| [Crooked Frame Fix](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crooked-frame-fix) | `antics/crooked-frame-fix` | A card or image hangs slightly askew from a single nail. |
| [Daisy Petal Decider](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/daisy-petal-decider) | `antics/daisy-petal-decider` | A daisy grows around any round avatar or spinner. |
| [Dreidel Spin Picker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dreidel-spin-picker) | `antics/dreidel-spin-picker` | A dreidel rests on the top edge of a card. |
| [Googly Eyes Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/googly-eyes-sticker) | `antics/googly-eyes-sticker` | Pairs of googly eyes stick themselves onto whatever you wrap. |
| [Jack-o'-Lantern Carver](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/jack-o-lantern-carver) | `antics/jack-o-lantern-carver` | A pumpkin sits on the top edge of whatever you wrap. |
| [Papel Picado Header](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/papel-picado-header) | `antics/papel-picado-header` | A string of tissue-paper banners with cut-out patterns hangs beneath your header and flutters when the cursor brushes past or the page scrolls. |
| [Price Tag Slasher](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/price-tag-slasher) | `antics/price-tag-slasher` | A paper price tag dangles on a string from a price or plan button. |
| [Pride Flag Cloth](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pride-flag-cloth) | `antics/pride-flag-cloth` | A small simulated cloth flag flies from a pole standing on your navbar and ripples in a light breeze. |
| [Shy Ghost Peek](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/shy-ghost-peek) | `antics/shy-ghost-peek` | Small ghosts peek out from behind a card and duck when the cursor rushes at them. |
| [String Lights Navbar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-string-lights) | `antics/navbar-string-lights` | A drooping strand of coloured bulbs hangs from the bottom edge of your navbar on a small rope simulation and sways when the cursor brushes it. |
| [Wishbone Snap Decider](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wishbone-snap-decider) | `antics/wishbone-snap-decider` | A wishbone straddles a two-option choice. |

</details>

<details>
<summary><b>Downtime & errors</b> (14): Offline, 404 and empty states people actually enjoy.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [403 Safe Dial](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/403-safe-dial) | `antics/403-safe-dial` | A combination dial beside your forbidden message. |
| [404 Digit Breakout](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-digit-breakout) | `antics/404-digit-breakout` | The digits 404 are built from bricks under your not-found message. |
| [404 Fridge Magnets](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-fridge-magnets) | `antics/404-fridge-magnets` | The page-not-found message is spelled in fridge magnets, with a few spare letters. |
| [Blinkenlights Simon](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/500-blinkenlights-simon) | `antics/500-blinkenlights-simon` | Your 500 page becomes a server-rack faceplate whose four status lights play a repeat-the-sequence memory game. |
| [Curtain Tug](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/coming-soon-curtain-tug) | `antics/coming-soon-curtain-tug` | A stage curtain hangs over the tile of a feature that is not out yet. |
| [Glass Case Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/read-only-glass-case) | `antics/read-only-glass-case` | A read-only form or editor sits behind a pane of glass. |
| [Hot Button Cooldown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rate-limit-hot-button) | `antics/rate-limit-hot-button` | A rate-limited button glows red-hot, shimmers with heat and shows the real time left. |
| [Inbox Zero Zen Garden](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/inbox-zero-zen-garden) | `antics/inbox-zero-zen-garden` | An empty inbox becomes a patch of raked sand behind your empty-state message. |
| [Morse Retry Key](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-morse-key) | `antics/offline-morse-key` | The Retry button of your offline notice is a telegraph key. |
| [Offline Paper Plane](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-paper-plane) | `antics/offline-paper-plane` | While the app is offline, the unsent draft waits as a paper plane on top of your offline banner. |
| [Pipe Connect Puzzle](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/maintenance-pipe-puzzle) | `antics/maintenance-pipe-puzzle` | A rotate-the-tile pipe puzzle for your downtime page: turn the pieces until water runs from the server to the browser. |
| [Plate Spinner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/503-plate-spinner) | `antics/503-plate-spinner` | Busy servers as plates wobbling on sticks above your "we are at capacity" message. |
| [Sonar Ping](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/no-results-sonar-ping) | `antics/no-results-sonar-ping` | A search with no results becomes a sonar scope with the query at its centre. |
| [Split-flap ETA](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/maintenance-flap-board) | `antics/maintenance-flap-board` | Your maintenance page shows its return time on a split-flap board. |

</details>

<details>
<summary><b>Waiting</b> (14): Loaders you can fidget with while the real work happens.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Agent Ant Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/agent-ant-trail) | `antics/agent-ant-trail` | A long agent run drawn as an ant trail: every real tool call is one ant carrying a labelled crumb to the nest, which counts them. |
| [Bubble Wrap Skeleton](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skeleton-bubble-wrap) | `antics/skeleton-bubble-wrap` | Skeleton placeholder rows made of bubble wrap, with a slow sheen instead of a shimmer. |
| [Chunk Marble Jar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/upload-marble-jar) | `antics/upload-marble-jar` | An upload shown as a glass jar: every chunk that arrives drops in as a marble, and the jar is sized so the whole file fills it. |
| [Flick Wheel Spinner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-flick-wheel) | `antics/spinner-flick-wheel` | An ordinary ring spinner that can be grabbed and flicked like a fidget spinner. |
| [Fuse Countdown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/countdown-fuse-spark) | `antics/countdown-fuse-spark` | A countdown drawn as a coiled fuse that burns down in exact proportion to the real time left, with the remaining time as text underneath. |
| [Pendulum Row](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-pendulum-row) | `antics/spinner-pendulum-row` | A row of hanging balls clacks back and forth as the loading indicator. |
| [Pluckable Skeleton Lines](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skeleton-string-pluck) | `antics/skeleton-string-pluck` | Skeleton text lines that act like strings. |
| [Putting Strip](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wait-putt-strip) | `antics/wait-putt-strip` | A progress bar with an opt-in putting green on top. |
| [Rib Stream Bar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-rib-stream) | `antics/progress-rib-stream` | A progress bar whose ribs drift backwards, the pattern that makes a bar feel faster, and act as a current. |
| [Route Bar Comet](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/route-bar-comet) | `antics/route-bar-comet` | The thin route-loading bar at the top of the page gets a glowing comet head that trails sparks. |
| [Shuffling Queue Line](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/queue-line-shuffle) | `antics/queue-line-shuffle` | Your real place in line as a row of little dots facing the door, with your own highlighted. |
| [Test Dot Matrix](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/test-dot-matrix) | `antics/test-dot-matrix` | A test run as a grid with one dot per test. |
| [Thinking Verb Reel](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/thinking-verb-reel) | `antics/thinking-verb-reel` | The assistant's status word sits on a slot-style reel that rolls through playful verbs and can be pulled or clicked to spin to another. |
| [Track Runner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-track-runner) | `antics/progress-track-runner` | A small runner jogs on the leading edge of a progress bar, with hurdles standing on the stretch still to come. |

</details>

<details>
<summary><b>Wins</b> (14): Celebrations that land on the interface, not over it.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [All-Green Stadium Wave](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tests-green-stadium-wave) | `antics/tests-green-stadium-wave` | When the whole suite passes, the row of test status dots does a stadium wave from left to right, each dot jumping and landing with a small squash. |
| [Approved Stamp](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/form-stamp-approved) | `antics/form-stamp-approved` | A rubber stamp thuds onto the submitted form with a small card shake and a patchy ink impression that is different every time. |
| [Caught-Up Sunrise](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/caught-up-sunrise-line) | `antics/caught-up-sunrise-line` | The "all caught up" divider in a feed. |
| [Confetti That Lands](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/confetti-lands-on-ui) | `antics/confetti-lands-on-ui` | A small burst of paper confetti leaves the thing you just finished, flutters down and comes to rest on the top edges of the real cards and buttons around it. |
| [Holographic Badge Tilt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rare-badge-holo-tilt) | `antics/rare-badge-holo-tilt` | A foil sheen for achievement badges. |
| [Membership Tree Rings](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/anniversary-tree-rings) | `antics/anniversary-tree-rings` | A "member since" badge drawn as a tree cross-section. |
| [Neon Live Sign](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/live-status-neon-flicker) | `antics/live-status-neon-flicker` | On launch the "Live" status badge stutters on like a neon tube, then holds a steady glow that falls softly on its neighbours. |
| [Odometer Counter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/counter-odometer-roll) | `antics/counter-odometer-roll` | A stat whose digits roll like a mechanical odometer. |
| [Pen-Stroke Strikethrough](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/strikethrough-pen-stroke) | `antics/strikethrough-pen-stroke` | A hand-drawn ink line scribbles across a finished task, with a different wobble every time. |
| [Praise Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/praise-sticker-slap) | `antics/praise-sticker-slap` | A round sticker is slapped onto a corner of a teammate's message or card at a slight angle, and the card gives a little under the press. |
| [Receipt Printout](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/receipt-printer-roll) | `antics/receipt-printer-roll` | A narrow paper receipt quietly prints out of the pay button with the line items and total, and hangs there. |
| [Scratch to Reveal](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/scratch-card-reveal) | `antics/scratch-card-reveal` | A layer of scratch-off foil covers a reward or result. |
| [Thumbtack Pin](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pin-item-thumbtack) | `antics/pin-item-thumbtack` | Pinning an item pushes a thumbtack into its card: the card dips under the push, then swings from the tack until it hangs straight again. |
| [Weekly Constellation](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/weekly-dots-constellation) | `antics/weekly-dots-constellation` | A week of day dots for a streak or daily goal. |

</details>

<details>
<summary><b>Cursor & element toys</b> (14): Buttons, cursors and text with a bit of physics.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Comet Dust Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/comet-dust-trail) | `antics/comet-dust-trail` | Sparks shed by the cursor fall under gravity, bounce once on the top edges of the real cards and buttons inside the wrapped area and rest there, glowing, until they fade. |
| [Creeping Vines](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/idle-vine-growth) | `antics/idle-vine-growth` | Leave the wrapped card alone and two vines creep out of its bottom-left corner and along its border, putting out leaves and the odd flower. |
| [Domino Topple Text](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/domino-topple-text) | `antics/domino-topple-text` | The letters of a line stand like dominoes. |
| [Falling Deleted Letters](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/falling-deleted-letters) | `antics/falling-deleted-letters` | Characters you remove with Backspace, Delete or cut drop out of the wrapped text field, tumble and pile up just below it. |
| [Flashlight Reveal](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/flashlight-reveal-panel) | `antics/flashlight-reveal-panel` | Keeps a panel in the dark except for a soft pool of light that trails the pointer and shows the content underneath. |
| [Googly Eyes Avatar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/googly-eyes-avatar) | `antics/googly-eyes-avatar` | Sticks a pair of googly eyes on any avatar or image. |
| [Iron Filings Field](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/iron-filings-field) | `antics/iron-filings-field` | The background of the wrapped area is strewn with iron filings that turn to lie along the magnetic field between the cursor and the real buttons, which act as fixed magnets. |
| [Jelly Press Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/jelly-press-button) | `antics/jelly-press-button` | Wrap any real button and it squashes under the press, then wobbles like set jelly on release, leaning away from the spot you pressed. |
| [Peel-Away Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/peel-sticker-card) | `antics/peel-sticker-card` | Turns an image or card into a sticker with one corner slightly lifted. |
| [Plucked Rope Text](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/plucked-rope-text) | `antics/plucked-rope-text` | A line of text strung on an invisible rope. |
| [Pointer Chaser Critter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pointer-chaser-critter) | `antics/pointer-chaser-critter` | A small winged puffball naps in the corner of the wrapped area. |
| [Pond Ripple Click](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ripple-pond-click) | `antics/ripple-pond-click` | Every click or tap inside the wrapped area drops a stone: rings spread from that point, and the real cards and buttons bob and tip as each wavefront passes under them. |
| [Scroll Wind Sway](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/scroll-wind-sway) | `antics/scroll-wind-sway` | A scroll box whose cards hang from their top edge like signs in a breeze. |
| [Sloshing Liquid Slider](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sloshing-liquid-slider) | `antics/sloshing-liquid-slider` | A real range input drawn as a glass tube of liquid with a plunger for a thumb. |

</details>

<details>
<summary><b>Easter eggs & pets</b> (14): Hidden triggers, retro modes and a creature for your navbar.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [CRT Scanline Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crt-scanline-mode) | `antics/crt-scanline-mode` | Typing a secret word turns whatever you wrap into an old tube screen: scanlines, an aperture mask, glass glare, colour fringing on the text and a slow rolling band. |
| [Cheat Code HUD](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cheat-code-hud) | `antics/cheat-code-hud` | A secret key sequence slides an arcade HUD out from the top edge of whatever you wrap. |
| [Colour Word Flood](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/colour-word-flood) | `antics/colour-word-flood` | Type a colour name such as "teal" and a wave of paint spreads out from the cursor, recolouring the accent of whatever you wrap: buttons, links, highlights. |
| [Desk Plant Growth](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/desk-plant-growth) | `antics/desk-plant-growth` | A potted plant stands on the top edge of a card and grows one leaf for each bit of activity your app reports, flowering when it is fully grown. |
| [Dungeon Map Sitemap](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dungeon-map-sitemap) | `antics/dungeon-map-sitemap` | A secret word draws your sitemap over the wrapped area as a character-cell dungeon. |
| [Grid Snake Game](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/grid-snake-game) | `antics/grid-snake-game` | A secret word starts a game of snake in the real cells of any grid you wrap, such as an activity heatmap. |
| [Hidden Item Hunt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hidden-item-hunt) | `antics/hidden-item-hunt` | Tucks a handful of tiny objects behind the real buttons, headings and tiles of whatever you wrap, with only a tip showing. |
| [Logo Tap Gravity](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/logo-tap-gravity) | `antics/logo-tap-gravity` | Tap the logo five times and gravity switches on: the real buttons, links and text inside whatever you wrap come loose and tumble into a heap you can drag, stack and throw. |
| [Mirror World Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mirror-world-mode) | `antics/mirror-world-mode` | Type the app's name backwards and whatever you wrap swings round like a door and stays mirrored, left to right. |
| [Navbar Pet Creature](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-pet-creature) | `antics/navbar-pet-creature` | A small sprout-headed creature lives on the top edge of your navbar. |
| [Nineties Homepage Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/nineties-homepage-mode) | `antics/nineties-homepage-mode` | A faint switch hides in the bottom-right corner of whatever you wrap. |
| [Page Barrel Roll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/page-barrel-roll) | `antics/page-barrel-roll` | Press R twice and whatever you wrap spins through one full turn, shrinking just enough that its corners stay inside its own box. |
| [Rage Click Soother](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rage-click-soother) | `antics/rage-click-soother` | Notices four quick, frustrated presses on the same element and answers with a slow breathing ring around it, a soft ripple under every further press and a short apology that fades by itself. |
| [Top-of-Hour Cuckoo](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/top-of-hour-cuckoo) | `antics/top-of-hour-cuckoo` | A tiny hatch sits on the top edge of a card. |

</details>

## Props

Every component accepts these, plus its own props, which are listed on its page on the site and in its `meta.ts`:

| Prop | Type | What it does |
| --- | --- | --- |
| `active` | `boolean` | Turn it off without unmounting. |
| `from`, `to` | `"MM-DD"` | A yearly date window. It may wrap past New Year. |

## Develop

```bash
git clone https://github.com/sumithprabhu/antics.git
cd antics
npm install
npm run dev        # the site, with a live preview of every component
npm run typecheck
npm run build      # library to packages/antics/dist, site to apps/web/dist
```

```
packages/antics/          the library (this is what goes to npm)
  src/core/               shared layer: canvas loop, height map, date windows
  src/components/<slug>/  index.tsx · meta.ts · demo.tsx
apps/web/                 the site: landing page and component browser
```

## Contributing

New antics, fixes and ideas are welcome. Read the [contributing guide](https://github.com/sumithprabhu/antics/blob/main/CONTRIBUTING.md) first; it covers what makes a good antic and how to add one. Found a bug or have an idea? [Open an issue](https://github.com/sumithprabhu/antics/issues).

If antics made you smile, a star helps other people find it.

## License

[MIT](https://github.com/sumithprabhu/antics/blob/main/LICENSE)
