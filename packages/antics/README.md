<div align="center">

<img src="https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/logo.svg" width="84" alt="antics logo">

# antics

**Components for the moments your app forgets.**

300 tiny, playful React components for festivals, downtime, waiting, wins and easter eggs.<br>
Snow piles up on *your* prompt box. Confetti lands on *your* buttons.

<a href="https://github.com/sumithprabhu/antics"><img alt="npm coming soon" src="https://img.shields.io/badge/npm-coming%20soon-ffd166?style=flat-square&labelColor=0b0d12"></a> <a href="https://github.com/sumithprabhu/antics/stargazers"><img alt="GitHub stars" src="https://img.shields.io/github/stars/sumithprabhu/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a> <a href="https://github.com/sumithprabhu/antics/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/sumithprabhu/antics?style=flat-square&labelColor=0b0d12&color=ffd166"></a> <a href="https://github.com/sumithprabhu/antics/blob/main/LICENSE"><img alt="license MIT" src="https://img.shields.io/badge/license-MIT-7ee2a8?style=flat-square&labelColor=0b0d12"></a>
<br>
<a href="#components"><img alt="components 300" src="https://img.shields.io/badge/components-300-ffd166?style=flat-square&labelColor=0b0d12"></a> <a href="https://react.dev"><img alt="React 18+" src="https://img.shields.io/badge/React-18+-61dafb?style=flat-square&labelColor=0b0d12&logo=react"></a> <a href="https://www.typescriptlang.org"><img alt="TypeScript included" src="https://img.shields.io/badge/TypeScript-included-3178c6?style=flat-square&labelColor=0b0d12&logo=typescript"></a> <a href="https://github.com/sumithprabhu/antics"><img alt="dependencies 0" src="https://img.shields.io/badge/dependencies-0-7ee2a8?style=flat-square&labelColor=0b0d12"></a> <a href="https://github.com/sumithprabhu/antics/blob/main/CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-7ee2a8?style=flat-square&labelColor=0b0d12"></a>


**[Play with them all](https://antics-ui.vercel.app/discover)** · [Quick start](#quick-start) · [Components](#components) · [Props](#props) · [Contributing](#contributing)

<br>

<a href="https://antics-ui.vercel.app/api/pick?slot=season&go=1"><img src="https://antics-ui.vercel.app/api/pick?slot=season" width="700" alt="The component in season now, being played with"></a>

<sub>Our pick for this time of year. It changes with the seasons; click it to play.</sub>

</div>

## Why antics?

- **It plays with your real UI.** Components wrap the elements you already have, or react to the cursor, typing and scrolling.
- **They are toys, not animations.** Roll it, pop it, flick it, scratch it, knock it over.
- **It stays out of the way.** Wrapped elements keep their clicks, focus and typing.
- **It turns up on time.** Give a component `from` and `to` dates and it appears every year, then removes itself.
- **It respects people.** Each component has a calmer version for `prefers-reduced-motion`.
- **It stays small.** No dependencies besides React, no image or audio files, and 5.5 kB gzipped at most per component.

<table>
<tr>
<td width="33%" align="center"><a href="https://antics-ui.vercel.app/api/pick?slot=day&go=1"><img src="https://antics-ui.vercel.app/api/pick?slot=day" alt="Today demo"></a><br><b>Today</b><br><sub>a new one every day</sub></td>
<td width="33%" align="center"><a href="https://antics-ui.vercel.app/api/pick?slot=week&go=1"><img src="https://antics-ui.vercel.app/api/pick?slot=week" alt="This week demo"></a><br><b>This week</b><br><sub>changes on Monday</sub></td>
<td width="33%" align="center"><a href="https://antics-ui.vercel.app/api/pick?slot=month&go=1"><img src="https://antics-ui.vercel.app/api/pick?slot=month" alt="This month demo"></a><br><b>This month</b><br><sub>one for the whole month</sub></td>
</tr>
</table>

## Quick start

```bash
npm install https://github.com/sumithprabhu/antics/releases/download/v0.4.0/antics-ui-0.4.0.tgz
```

That installs straight from the [GitHub release](https://github.com/sumithprabhu/antics/releases). It is coming to npm as `antics-ui`; your imports will stay the same.

Wrap the element you want it to play on:

```tsx
import { SnowPile } from 'antics-ui/snow-pile'

export function Composer() {
  return (
    // Runs every year from 15 Dec to 5 Jan, then removes itself.
    <SnowPile from="12-15" to="01-05">
      <PromptBox />
    </SnowPile>
  )
}
```

Import one component at a time, as above, or from the root with `import { SnowPile } from 'antics-ui'`. Both are tree-shakeable.

## Components

300 components in 8 categories, organised by when you would use them. Open a category to see what is inside.

<details open>
<summary><b>Seasons & weather</b> (46): Snow, leaves, fog and fireflies that land on your UI.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Acorn Drop](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/acorn-drop-bounce) | `antics-ui/acorn-drop-bounce` | An oak branch runs along the underside of your navbar, heavy with acorns. |
| [Aurora Ribbon Header](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/aurora-ribbon-header) | `antics-ui/aurora-ribbon-header` | Soft aurora curtains rise from behind a header or prompt box and drift on their own. |
| [Beach Ball Bounce](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/beach-ball-bounce) | `antics-ui/beach-ball-bounce` | A beach ball drops in and bounces on the top edge of whatever you wrap, off the sides and back. |
| [Bird Perch Navbar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bird-perch-navbar) | `antics-ui/bird-perch-navbar` | Small birds perch along the top edge of a navbar or card, hopping, turning and pecking. |
| [Bonsai Prune Widget](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bonsai-prune-widget) | `antics-ui/bonsai-prune-widget` | A bonsai in a glazed pot stands on a card. |
| [Bubble Rise Pop](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bubble-rise-pop) | `antics-ui/bubble-rise-pop` | Soap bubbles rise through your layout. |
| [Bud Bloom Checkbox](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bud-bloom-checkbox) | `antics-ui/bud-bloom-checkbox` | Every checkbox in the list you wrap grows a small bud on its top edge. |
| [Butterfly Button Perch](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/butterfly-button-perch) | `antics-ui/butterfly-button-perch` | Butterflies settle on your buttons and badges and slowly fan their wings. |
| [Campfire](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/campfire-ember-poke) | `antics-ui/campfire-ember-poke` | A campfire burns under your empty state. |
| [Candle Burn Session](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/candle-burn-session) | `antics-ui/candle-burn-session` | A candle stands on the corner of an input or card for late-night sessions. |
| [Conker String Swing](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/conker-string-swing) | `antics-ui/conker-string-swing` | Two shiny conkers hang on strings under your navbar. |
| [Cornice Avalanche](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cornice-avalanche-card) | `antics-ui/cornice-avalanche-card` | Snow has built up into a heavy overhang along the top of your card. |
| [Crack Ice Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crack-ice-button) | `antics-ui/crack-ice-button` | Your button is frozen under a sheet of ice with icicles hanging off it. |
| [Dandelion Blow Seeds](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dandelion-blow-seeds) | `antics-ui/dandelion-blow-seeds` | Dandelion clocks grow on the top edge of your card. |
| [Desk Cactus Bloom](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/desk-cactus-bloom) | `antics-ui/desk-cactus-bloom` | A potted cactus stands on a card with a watering can beside it. |
| [Firefly Cup Gather](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/firefly-cup-gather) | `antics-ui/firefly-cup-gather` | Fireflies drift around the element you wrap, their blinks slowly falling into loose sync. |
| [Fish School Boids](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/fish-school-boids) | `antics-ui/fish-school-boids` | A school of fish swims around the cards on a page. |
| [Float Bob Waterline](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/float-bob-waterline) | `antics-ui/float-bob-waterline` | Water fills the lower half of a card and your chips float on it. |
| [Flytrap Snap Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/flytrap-snap-corner) | `antics-ui/flytrap-snap-corner` | A flytrap grows on a top corner of a card and turns its jaws toward a fly buzzing overhead. |
| [Frozen Pond Skater](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/frozen-pond-skater) | `antics-ui/frozen-pond-skater` | An empty space frozen into a pond with a snowy bank. |
| [Grass Edge Mow](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/grass-edge-mow) | `antics-ui/grass-edge-mow` | A strip of lawn grows along the top edge of a footer, with a mower parked on it. |
| [Hail Bounce Clatter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hail-bounce-clatter) | `antics-ui/hail-bounce-clatter` | Hailstones clatter onto the top of your card, bounce high, knock into each other, pile up and melt away. |
| [Hanging Vine Curtain](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hanging-vine-curtain) | `antics-ui/hanging-vine-curtain` | A curtain of leafy vines hangs from the bottom of a navbar. |
| [Ice Cream Melt Badge](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ice-cream-melt-badge) | `antics-ui/ice-cream-melt-badge` | An ice cream cone stands on your card, melting and dripping. |
| [Jellyfish Pulse Drift](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/jellyfish-pulse-drift) | `antics-ui/jellyfish-pulse-drift` | Jellyfish pulse through a page area, trailing tentacles that drape over the edges of cards and buttons. |
| [Ladybug Crawl Border](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ladybug-crawl-border) | `antics-ui/ladybug-crawl-border` | Ladybugs walk all the way round the border of an input or card, upside down along the bottom. |
| [Laundry Line Flap](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/laundry-line-flap) | `antics-ui/laundry-line-flap` | A washing line is strung under your navbar with shirts, socks and towels flapping in the breeze. |
| [Leaf Pile Dive](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/leaf-pile-dive) | `antics-ui/leaf-pile-dive` | Autumn leaves flutter down inside a sidebar or card and heap up in a bottom corner. |
| [Message Bottle Drift](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/message-bottle-drift) | `antics-ui/message-bottle-drift` | A corked bottle bobs on water along the top edge of a footer. |
| [Meteor Shower Streaks](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/meteor-shower-streaks) | `antics-ui/meteor-shower-streaks` | A night sky opens above your card. |
| [Monarch Landing](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/monarch-flutter-landing) | `antics-ui/monarch-flutter-landing` | Monarch butterflies settle along the top of whatever has focus, slowly opening and closing their wings, and move over when the focus moves. |
| [Navbar Icicle Row](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-icicle-row) | `antics-ui/navbar-icicle-row` | Icicles hang from the bottom edge of your navbar and slowly lengthen, dripping as they grow. |
| [Paper Boat Stream](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/paper-boat-stream) | `antics-ui/paper-boat-stream` | A little stream runs along the bottom of a section and over the edge as a waterfall. |
| [Pinwheel Spin Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pinwheel-spin-corner) | `antics-ui/pinwheel-spin-corner` | Paper pinwheels stand on the top corners of a card. |
| [Puddle Splash Footer](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/puddle-splash-footer) | `antics-ui/puddle-splash-footer` | Rain has left puddles on the ground above your footer, and they really mirror what stands above them. |
| [Rain Streak Pane](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rain-streak-pane) | `antics-ui/rain-streak-pane` | Raindrops bead on your card as if it were a window, merge, and run down in streaks. |
| [Sandcastle Stack Builder](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sandcastle-stack-builder) | `antics-ui/sandcastle-stack-builder` | Your card gets a sandy top and a bucket that follows the cursor. |
| [Skipping Stone Flick](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skipping-stone-flick) | `antics-ui/skipping-stone-flick` | A strip of still water sits on a divider or along the top of a footer. |
| [Snow Pile](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/snow-pile) | `antics-ui/snow-pile` | Snow falls and piles up along the top edge of whatever you wrap. |
| [Sprinkler Arc Lawn](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sprinkler-arc-lawn) | `antics-ui/sprinkler-arc-lawn` | A brass sprinkler waters the lawn on top of your card. |
| [Storm Cloud Drag](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/storm-cloud-drag) | `antics-ui/storm-cloud-drag` | A small grey cloud floats inside the area you wrap. |
| [Sunflower Follow Cursor](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sunflower-follow-cursor) | `antics-ui/sunflower-follow-cursor` | A row of sunflowers stands on your card and turns to face the cursor as if it were the sun. |
| [Tide Wash Footer](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tide-wash-footer) | `antics-ui/tide-wash-footer` | A strip of beach above your footer. |
| [Umbrella Cursor Shelter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/umbrella-cursor-shelter) | `antics-ui/umbrella-cursor-shelter` | It rains on your card and the cursor carries an umbrella. |
| [Wind Chime Hang](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wind-chime-hang) | `antics-ui/wind-chime-hang` | A wind chime hangs under your navbar. |
| [Wipe Foggy Pane](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wipe-foggy-pane) | `antics-ui/wipe-foggy-pane` | A card, image or hero panel mists over like a cold window. |

</details>

<details>
<summary><b>Asian festivals</b> (46): Diwali, Holi, Lunar New Year, Sankranti and more.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Akash Kandil Lantern](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/akash-kandil-swing) | `antics-ui/akash-kandil-swing` | A paper star lantern hangs on a string from the corner of a card. |
| [Anar Fountain Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/anar-fountain-submit) | `antics-ui/anar-fountain-submit` | A small cone-shaped anar stands on top of a button and fountains gold sparks when a submit succeeds. |
| [Banderitas Bunting](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/banderitas-repin-bunting) | `antics-ui/banderitas-repin-bunting` | A string of bright fiesta flags is pinned along your card. |
| [Bo Bing Dice Bowl](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bo-bing-dice-bowl) | `antics-ui/bo-bing-dice-bowl` | A porcelain bowl with six dice sits on the top edge of whatever you wrap. |
| [Dahi Handi Pyramid](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dahi-handi-stack) | `antics-ui/dahi-handi-stack` | A clay pot of curd hangs from a garland above a card, and a little crowd waits underneath. |
| [Daruma Goal Doll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/daruma-eye-goal) | `antics-ui/daruma-eye-goal` | A round daruma doll with two blank eyes stands on your goal card. |
| [Diya Row on the Ledge](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/diya-row-ledge) | `antics-ui/diya-row-ledge` | A row of clay diyas sits along the top edge of whatever you wrap. |
| [Dragon Dance Pearl Chase](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dragon-dance-pearl) | `antics-ui/dragon-dance-pearl` | Your cursor carries a glowing pearl and a long dragon on poles chases it, threading in front of the card and then behind it. |
| [Firecracker String](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/firecracker-string-pop) | `antics-ui/firecracker-string-pop` | A string of red firecrackers hangs down the side of whatever you wrap. |
| [Fu Flip Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/fu-flip-sticker) | `antics-ui/fu-flip-sticker` | A red paper diamond with the character for good fortune is stuck on a card like a door decoration. |
| [Goldfish Scoop](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/goldfish-scoop-poi) | `antics-ui/goldfish-scoop-poi` | A shallow summer-fair pool full of goldfish, with a paper scoop for a cursor. |
| [Ground Chakri Spinner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/chakri-spin-border) | `antics-ui/chakri-spin-border` | A coiled ground firework sits on the corner of a button. |
| [Handi Rope Tease](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/handi-rope-tease) | `antics-ui/handi-rope-tease` | You hold the rope this time. |
| [Kash Grass Footer](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/kash-grass-footer) | `antics-ui/kash-grass-footer` | Feathery white kash grass, the sign of Bengali autumn, grows along the top edge of a footer or card and sways in a light breeze. |
| [Koinobori Wind Pole](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/koinobori-wind-pole) | `antics-ui/koinobori-wind-pole` | Three carp streamers ripple from a pole on your card. |
| [Koma Spinning Top](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/koma-top-spin) | `antics-ui/koma-top-spin` | Painted wooden tops lie on the edge of a card with their strings wound on. |
| [Krathong Build and Float](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/krathong-build-float) | `antics-ui/krathong-build-float` | Build a little banana-leaf raft on the jetty: drag on leaves, flowers and a candle, as many as you like. |
| [Kumquat Tree Decorating](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/kumquat-tree-decorate) | `antics-ui/kumquat-tree-decorate` | A potted kumquat tree heavy with fruit stands on your card. |
| [Lion Dance Lettuce](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/lion-dance-lettuce) | `antics-ui/lion-dance-lettuce` | A dancing lion peeks over your card and watches the cursor. |
| [Lohri Bonfire Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/lohri-bonfire-toss) | `antics-ui/lohri-bonfire-toss` | A small bonfire burns on top of a card, with a plate of popcorn, peanuts and rewri beside it. |
| [Lotus Breath Bloom](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/lotus-breath-bloom) | `antics-ui/lotus-breath-bloom` | A closed lotus bud rests on a lily pad at the bottom edge of a text area. |
| [Marigold Toran](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/marigold-toran-navbar) | `antics-ui/marigold-toran-navbar` | A garland of marigolds and mango leaves hangs under your navbar. |
| [Mela Giant Wheel](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mela-giant-wheel) | `antics-ui/mela-giant-wheel` | A fairground giant wheel stands in the corner of a page or card and turns as you scroll. |
| [Mochi Stretch](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mochi-stretch-puff) | `antics-ui/mochi-stretch-puff` | A rice cake toasts on a tiny grill on top of a button. |
| [Mooncake Mold Press](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mooncake-mold-press) | `antics-ui/mooncake-mold-press` | Press a carved wooden mold down onto a ball of dough and let go: it lifts off a golden mooncake stamped with your own letter or symbol. |
| [Oonjal Swing](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/oonjal-swing-badge) | `antics-ui/oonjal-swing-badge` | A flower-decked plank swing, the oonjal of Onam, hangs on two garlanded ropes under a navbar or card with a badge seated on it. |
| [Patang and Firki](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/patang-firki-tether) | `antics-ui/patang-firki-tether` | A paper kite and its string spool sit docked on top of a button. |
| [Petal Catch](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sakura-petal-catch) | `antics-ui/sakura-petal-catch` | Cherry petals drift down past whatever you wrap. |
| [Phuljhari Sparkler Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/phuljhari-sparkler-trail) | `antics-ui/phuljhari-sparkler-trail` | A clay pot of Diwali sparklers stands in the corner. |
| [Pichkari Pump](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pichkari-pump-spray) | `antics-ui/pichkari-pump-spray` | A brass Holi water pump sits under your content. |
| [Pookalam Ring Builder](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pookalam-ring-builder) | `antics-ui/pookalam-ring-builder` | An Onam flower carpet around an avatar or logo. |
| [Rabbit Lantern Pull-along](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rabbit-lantern-pull) | `antics-ui/rabbit-lantern-pull` | A glowing paper rabbit on wheels stands on top of your navbar with its string lying beside it. |
| [Rakhi Thread Tie](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rakhi-thread-tie) | `antics-ui/rakhi-thread-tie` | A rakhi hangs on a peg above a button or avatar. |
| [Rangoli Symmetry Doodle](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rangoli-symmetry-doodle) | `antics-ui/rangoli-symmetry-doodle` | A patch of floor and a row of brass bowls. |
| [Red Envelope Pull](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hongbao-corner-pull) | `antics-ui/hongbao-corner-pull` | A red envelope peeks out from behind a card. |
| [River of Stars Link](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/star-river-link) | `antics-ui/star-river-link` | A strip of night sky sits above a header, with a bright star at each end and the river of stars between them. |
| [Sakura Branch Shake](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sakura-branch-shake) | `antics-ui/sakura-branch-shake` | A cherry branch in flower reaches out from behind the corner of a card. |
| [Senko Hanabi](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/senko-hanabi-hold) | `antics-ui/senko-hanabi-hold` | A twisted-paper hand sparkler hangs under a button. |
| [Sky Lantern Release](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/khom-loi-release) | `antics-ui/khom-loi-release` | A limp paper sky lantern waits on top of a button. |
| [Songkran Bucket Douse](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/songkran-bucket-douse) | `antics-ui/songkran-bucket-douse` | A brimming bucket stands on your card. |
| [Star Lantern Glow](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/star-lantern-glow) | `antics-ui/star-lantern-glow` | A star lantern made of coloured cellophane hangs from a bamboo stick over your card, and its light falls on it. |
| [Tangyuan Roll and Bob](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tangyuan-roll-bob) | `antics-ui/tangyuan-roll-bob` | Pinch some rice dough off the board and move your hand about to roll it: it gets rounder and bigger. |
| [Tuho Arrow Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tuho-arrow-pot) | `antics-ui/tuho-arrow-pot` | A narrow-necked bronze pot stands at one end of the top edge of whatever you wrap and a blunt arrow waits at the other. |
| [Typing Colour Puffs](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/holi-typing-puffs) | `antics-ui/holi-typing-puffs` | Every keystroke in the wrapped text box puffs gulal powder out of the caret, with a new colour for each word. |
| [Water Balloon Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/holi-balloon-toss) | `antics-ui/holi-balloon-toss` | A wooden tray of water balloons sits under your content. |
| [Water Yo-yo Balloon](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/yoyo-balloon-bob) | `antics-ui/yoyo-balloon-bob` | A painted water balloon from a summer festival stall hangs under a button on its elastic. |

</details>

<details>
<summary><b>Holidays</b> (41): Christmas, Halloween, New Year and the rest of the calendar.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Advent Door Grid](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/advent-door-grid) | `antics-ui/advent-door-grid` | A grid of numbered cardboard doors. |
| [Ball Drop Countdown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ball-drop-countdown) | `antics-ui/ball-drop-countdown` | A crystal ball sits on a pole on top of your card, next to a live countdown. |
| [Bat Roost](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bat-roost-navbar) | `antics-ui/bat-roost-navbar` | Bats hang asleep from the undersides of your navbar and cards, wrapped in their wings. |
| [Bead Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/bead-strand-toss) | `antics-ui/bead-strand-toss` | Strands of shiny party beads hang from a hook. |
| [Black Cat on the Ledge](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/black-cat-ledge-walk) | `antics-ui/black-cat-ledge-walk` | A black cat sits on the top edge of your cards. |
| [Candy Heart Tags](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/candy-heart-chips) | `antics-ui/candy-heart-chips` | Tags as stamped candy hearts in a loose heap. |
| [Catherine Wheel](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/catherine-wheel-spin) | `antics-ui/catherine-wheel-spin` | A striped paper Catherine wheel is nailed to the corner of your card or avatar. |
| [Cauldron Brew Input](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cauldron-brew-input) | `antics-ui/cauldron-brew-input` | A cauldron simmers under your text field. |
| [Chocolate Box](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/chocolate-box-grid) | `antics-ui/chocolate-box-grid` | A box of assorted chocolates. |
| [Clover Patch Hunt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/clover-patch-hunt) | `antics-ui/clover-patch-hunt` | A patch of shamrocks sprouts along the bottom edge of a card and parts as the cursor brushes through it. |
| [Confetti Broom Sweep](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/confetti-broom-sweep) | `antics-ui/confetti-broom-sweep` | It is 1 January and last night’s confetti is still lying all over your card. |
| [Cork Pop Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cork-pop-button) | `antics-ui/cork-pop-button` | A wired cork sits in a foil neck on top of your button. |
| [Cupid's Bow](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cupid-arrow-link) | `antics-ui/cupid-arrow-link` | A golden bow with an arrow on the string. |
| [Daisy Petal Decider](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/daisy-petal-decider) | `antics-ui/daisy-petal-decider` | A daisy grows around any round avatar or spinner. |
| [Dreidel Spin Picker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dreidel-spin-picker) | `antics-ui/dreidel-spin-picker` | A dreidel rests on the top edge of a card. |
| [Egg Roll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/egg-roll-slope) | `antics-ui/egg-roll-slope` | Painted eggs lie along the top of your cards. |
| [Fanous Lanterns](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/fanous-lantern-hang) | `antics-ui/fanous-lantern-hang` | Brass and coloured-glass lanterns hang from your navbar on chains. |
| [Gift-Wrapped Card](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/gift-wrap-card) | `antics-ui/gift-wrap-card` | Your card arrives as a present. |
| [Googly Eyes Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/googly-eyes-sticker) | `antics-ui/googly-eyes-sticker` | Pairs of googly eyes stick themselves onto whatever you wrap. |
| [Hanging Ornaments](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ornament-hang-badges) | `antics-ui/ornament-hang-badges` | Glass baubles hang on threads from the bottom edge of a card or bar. |
| [Jack-o'-Lantern Carver](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/jack-o-lantern-carver) | `antics-ui/jack-o-lantern-carver` | A pumpkin sits on the top edge of whatever you wrap. |
| [Jam Doughnut](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sufganiyah-jam-fill) | `antics-ui/sufganiyah-jam-fill` | A jam doughnut cut in half, with a piping bag in the top. |
| [Keystroke Firework Show](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/keystroke-firework-show) | `antics-ui/keystroke-firework-show` | A row of little mortars stands on your text field. |
| [Papel Picado Header](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/papel-picado-header) | `antics-ui/papel-picado-header` | A string of tissue-paper banners with cut-out patterns hangs beneath your header and flutters when the cursor brushes past or the page scrolls. |
| [Paper Chain Countdown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/paper-chain-countdown) | `antics-ui/paper-chain-countdown` | A paper chain hangs across your header with one loop for each day left. |
| [Party Horn Tooltip](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/party-horn-tooltip) | `antics-ui/party-horn-tooltip` | A tooltip that is a party blower. |
| [Plate Smash Doorstep](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/plate-smash-doorstep) | `antics-ui/plate-smash-doorstep` | A stack of plates waits under your card. |
| [Popper String Pull](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/popper-string-pull) | `antics-ui/popper-string-pull` | A party popper stuck to the corner of your card. |
| [Price Tag Slasher](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/price-tag-slasher) | `antics-ui/price-tag-slasher` | A paper price tag dangles on a string from a price or plan button. |
| [Pride Flag Cloth](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pride-flag-cloth) | `antics-ui/pride-flag-cloth` | A small simulated cloth flag flies from a pole standing on your navbar and ripples in a light breeze. |
| [Shy Ghost Peek](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/shy-ghost-peek) | `antics-ui/shy-ghost-peek` | Small ghosts peek out from behind a card and duck when the cursor rushes at them. |
| [Snow Globe Card](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/snow-globe-card) | `antics-ui/snow-globe-card` | Your logo, avatar or number inside a glass snow globe. |
| [Sparkler Heading](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sparkler-heading-trace) | `antics-ui/sparkler-heading-trace` | A lit sparkler burns its way round the letters of your heading and leaves them glowing. |
| [Spider Web Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spider-web-corner) | `antics-ui/spider-web-corner` | A small spider spins a web across the corner of your card and hangs it with dew. |
| [Spider on a Thread](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spider-thread-drop) | `antics-ui/spider-thread-drop` | A big-eyed spider hangs from your navbar on a stretchy thread and drops lower as you scroll. |
| [Stein Foam Progress](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/stein-foam-progress) | `antics-ui/stein-foam-progress` | A glass mug that fills as your progress rises, with a head of foam that spills over the rim at 100 percent. |
| [String Lights Navbar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-string-lights) | `antics-ui/navbar-string-lights` | A drooping strand of coloured bulbs hangs from the bottom edge of your navbar on a small rope simulation and sways when the cursor brushes it. |
| [Tape Measure](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tape-measure-snapback) | `antics-ui/tape-measure-snapback` | A steel tape measure lying on your page. |
| [Trick or Treat Door](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/trick-treat-door) | `antics-ui/trick-treat-door` | A little front door with a brass knocker and a pumpkin bucket beside it. |
| [Vase and Bouquet](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/vase-bouquet-builder) | `antics-ui/vase-bouquet-builder` | A vase and a pail of cut flowers. |
| [Wax Seal Envelope](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wax-seal-envelope) | `antics-ui/wax-seal-envelope` | Your content arrives as a sealed letter. |

</details>

<details>
<summary><b>Downtime & errors</b> (25): Offline, 404 and empty states people actually enjoy.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [404 Digit Breakout](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-digit-breakout) | `antics-ui/404-digit-breakout` | The digits 404 are built from bricks under your not-found message. |
| [404 Fridge Magnets](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-fridge-magnets) | `antics-ui/404-fridge-magnets` | The page-not-found message is spelled in fridge magnets, with a few spare letters. |
| [Countdown Yo-yo](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/reconnect-countdown-yoyo) | `antics-ui/reconnect-countdown-yoyo` | The retry countdown is printed on a yo-yo hanging from your reconnecting banner. |
| [Curtain Tug](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/coming-soon-curtain-tug) | `antics-ui/coming-soon-curtain-tug` | A stage curtain hangs over the tile of a feature that is not out yet. |
| [Empty Cart Roller](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/empty-cart-roller) | `antics-ui/empty-cart-roller` | An empty shopping cart stands on the floor of your empty cart page, next to a few suggested products. |
| [Empty Cookie Jar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/storage-blocked-cookie-jar) | `antics-ui/storage-blocked-cookie-jar` | For when the browser blocks cookies: an empty glass jar with its lid clamped on. |
| [Feed Fishing Line](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/empty-feed-fishing-line) | `antics-ui/empty-feed-fishing-line` | An empty feed becomes a quiet pond with a rod on the jetty. |
| [Gravity Spill](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-gravity-spill) | `antics-ui/404-gravity-spill` | Click the 404 page and it comes apart: the big digits, every single word and the picture tumble down, land on the buttons and pile up on the floor. |
| [Hot Button Cooldown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rate-limit-hot-button) | `antics-ui/rate-limit-hot-button` | A rate-limited button glows red-hot, shimmers with heat and shows the real time left. |
| [Inbox Zero Zen Garden](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/inbox-zero-zen-garden) | `antics-ui/inbox-zero-zen-garden` | An empty inbox becomes a patch of raked sand behind your empty-state message. |
| [Lazy Susan Browse](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/browse-lazy-susan) | `antics-ui/browse-lazy-susan` | When a search finds nothing, serve something else: a wooden lazy susan of silver covered dishes. |
| [Loose Cable Plug](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-cable-plug) | `antics-ui/offline-cable-plug` | A heavy cable dangles from your offline banner. |
| [Morse Retry Key](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-morse-key) | `antics-ui/offline-morse-key` | The Retry button of your offline notice is a telegraph key. |
| [Offline Doodle Pad](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-page-doodle) | `antics-ui/offline-page-doodle` | While offline, the stale page becomes a wooden-framed chalkboard you can draw on with grainy chalk in several colours, or rub clean with a felt eraser. |
| [Offline Paper Plane](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-paper-plane) | `antics-ui/offline-paper-plane` | While the app is offline, the unsent draft waits as a paper plane on top of your offline banner. |
| [Overstuffed Suitcase](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/storage-full-suitcase) | `antics-ui/storage-full-suitcase` | Storage is full, so the suitcase will not close. |
| [Padlock Jiggle](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/locked-feature-padlock) | `antics-ui/locked-feature-padlock` | A chain and a heavy brass padlock hang across a feature that is not available yet. |
| [Pedal Bin](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/empty-bin-pedal) | `antics-ui/empty-bin-pedal` | A steel pedal bin for an empty trash view. |
| [Pipe Connect Puzzle](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/maintenance-pipe-puzzle) | `antics-ui/maintenance-pipe-puzzle` | A rotate-the-tile pipe puzzle for your downtime page: turn the pieces until water runs from the server to the browser. |
| [Session Ice Cube](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/session-ice-cube) | `antics-ui/session-ice-cube` | An ice cube with a key frozen inside stands on your header and melts at the real speed of the session, dripping over the edge. |
| [Split-flap ETA](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/maintenance-flap-board) | `antics-ui/maintenance-flap-board` | Your maintenance page shows its return time on a split-flap board. |
| [Take a Ticket](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rate-limit-ticket-pull) | `antics-ui/rate-limit-ticket-pull` | A deli-counter ticket machine for when there are too many requests. |
| [Tear-off Launch Calendar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/launch-tearoff-calendar) | `antics-ui/launch-tearoff-calendar` | A block calendar counting the days to launch. |
| [Tear-off Missing Poster](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/404-tearoff-poster) | `antics-ui/404-tearoff-poster` | A "missing" poster for the page that is not there, pinned up with a fringe of tear-off tabs. |
| [Tin Can Phone](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/offline-tin-can-phone) | `antics-ui/offline-tin-can-phone` | Two tin cans on a string sit under your offline message. |

</details>

<details>
<summary><b>Waiting</b> (32): Loaders you can fidget with while the real work happens.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Agent Ant Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/agent-ant-trail) | `antics-ui/agent-ant-trail` | A long agent run drawn as an ant trail: every real tool call is one ant carrying a labelled crumb to the nest, which counts them. |
| [Chunk Marble Jar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/upload-marble-jar) | `antics-ui/upload-marble-jar` | An upload shown as a glass jar: every chunk that arrives drops in as a marble, and the jar is sized so the whole file fills it. |
| [Clay Thinking Orb](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/thinking-clay-orb) | `antics-ui/thinking-clay-orb` | A thinking indicator that is a soft lump of clay, slowly kneading itself. |
| [Developing Thumbnail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/upload-photo-develop) | `antics-ui/upload-photo-develop` | An uploading photo lies in a darkroom tray and develops: blank paper at first, then clearer with every byte sent. |
| [Domino Line](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-domino-line) | `antics-ui/progress-domino-line` | A progress bar made of standing dominoes. |
| [Download Bucket Catch](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/download-bucket-catch) | `antics-ui/download-bucket-catch` | A download shown as fat drops falling into a see-through bucket. |
| [Elastic Ring](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-elastic-ring) | `antics-ui/spinner-elastic-ring` | A spinner made of a fat rubber ring. |
| [Export Paper Roll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/export-printer-roll) | `antics-ui/export-printer-roll` | An export prints out of its own button on striped computer paper, and the length of the paper is the real percentage. |
| [Flick Wheel Spinner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-flick-wheel) | `antics-ui/spinner-flick-wheel` | An ordinary ring spinner that can be grabbed and flicked like a fidget spinner. |
| [Flip Hourglass](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-hourglass-flip) | `antics-ui/spinner-hourglass-flip` | An hourglass with real falling sand as a loading spinner. |
| [Fuse Countdown](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/countdown-fuse-spark) | `antics-ui/countdown-fuse-spark` | A countdown drawn as a coiled fuse that burns down in exact proportion to the real time left, with the remaining time as text underneath. |
| [Gear Crank](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-gear-crank) | `antics-ui/spinner-gear-crank` | A spinner of three meshed metal gears. |
| [Hungry Dropzone](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dropzone-hungry-mouth) | `antics-ui/dropzone-hungry-mouth` | A file dropzone with a face. |
| [Jelly Skeleton Cards](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skeleton-jelly-cards) | `antics-ui/skeleton-jelly-cards` | Skeleton cards made of see-through jelly. |
| [Orbit Sling](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-orbit-sling) | `antics-ui/spinner-orbit-sling` | A loading spinner that is a tiny solar system. |
| [Pendulum Row](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spinner-pendulum-row) | `antics-ui/spinner-pendulum-row` | A row of hanging balls clacks back and forth as the loading indicator. |
| [Pluckable Skeleton Lines](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/skeleton-string-pluck) | `antics-ui/skeleton-string-pluck` | Skeleton text lines that act like strings. |
| [Pluckable Waveform](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/audio-wave-pluck) | `antics-ui/audio-wave-pluck` | Audio that is still being processed shows as a row of tight strings between two rails. |
| [Putting Strip](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/wait-putt-strip) | `antics-ui/wait-putt-strip` | A progress bar with an opt-in putting green on top. |
| [Rib Stream Bar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-rib-stream) | `antics-ui/progress-rib-stream` | A progress bar whose ribs drift backwards, the pattern that makes a bar feel faster, and act as a current. |
| [Rope Tug Bar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-rope-tug) | `antics-ui/progress-rope-tug` | A progress bar made of thick rope strung between two posts, with a knot and a little flag at the real percentage. |
| [Route Bar Comet](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/route-bar-comet) | `antics-ui/route-bar-comet` | The thin route-loading bar at the top of the page gets a glowing comet head that trails sparks. |
| [Shuffling Queue Line](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/queue-line-shuffle) | `antics-ui/queue-line-shuffle` | Your real place in line as a row of little dots facing the door, with your own highlighted. |
| [Slingshot Refresh](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pull-refresh-slingshot) | `antics-ui/pull-refresh-slingshot` | A slingshot stands behind the top of your list. |
| [Sloshing Fill](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-fill-slosh) | `antics-ui/progress-fill-slosh` | A progress bar that is a glass tank filling with liquid, with a rubber duck afloat in it. |
| [Step List Marble Run](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/agent-step-marble-run) | `antics-ui/agent-step-marble-run` | An agent's step list that is also a marble run. |
| [Test Dot Matrix](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/test-dot-matrix) | `antics-ui/test-dot-matrix` | A test run as a grid with one dot per test. |
| [Thinking Verb Reel](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/thinking-verb-reel) | `antics-ui/thinking-verb-reel` | The assistant's status word sits on a slot-style reel that rolls through playful verbs and can be pulled or clicked to spin to another. |
| [Thought Bubble Popper](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/thought-bubble-popper) | `antics-ui/thought-bubble-popper` | Each real reasoning step floats up out of the thinking dots as a soap bubble with its title inside. |
| [Track Runner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/progress-track-runner) | `antics-ui/progress-track-runner` | A small runner jogs on the leading edge of a progress bar, with hurdles standing on the stretch still to come. |
| [Upload Rocket Climb](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/upload-rocket-climb) | `antics-ui/upload-rocket-climb` | An upload shown as a rocket climbing from the clouds to the moon, its height always the real percentage. |
| [Wind-up Timer Dial](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/countdown-dial-windup) | `antics-ui/countdown-dial-windup` | A countdown on a chunky kitchen timer. |

</details>

<details>
<summary><b>Wins</b> (31): Celebrations that land on the interface, not over it.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [All-Green Stadium Wave](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tests-green-stadium-wave) | `antics-ui/tests-green-stadium-wave` | When the whole suite passes, the row of test status dots does a stadium wave from left to right, each dot jumping and landing with a small squash. |
| [Approved Stamp](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/form-stamp-approved) | `antics-ui/form-stamp-approved` | A rubber stamp thuds onto the submitted form with a small card shake and a patchy ink impression that is different every time. |
| [Avatar High Five](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/high-five-hands-meet) | `antics-ui/high-five-hands-meet` | Two avatars with their hands up. |
| [Avatar Party Hat](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/avatar-party-hat) | `antics-ui/avatar-party-hat` | A striped party hat drops onto the avatar and lands a little crooked. |
| [Badge Bubble Pop](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/unread-badge-pop) | `antics-ui/unread-badge-pop` | An unread badge that is a soap bubble. |
| [Blow Out the Candles](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/birthday-candle-blowout) | `antics-ui/birthday-candle-blowout` | Birthday candles stand in icing along the top edge of your card. |
| [Caught-Up Sunrise](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/caught-up-sunrise-line) | `antics-ui/caught-up-sunrise-line` | The "all caught up" divider in a feed. |
| [Checkbox Liftoff](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/checkbox-rocket-launch) | `antics-ui/checkbox-rocket-launch` | Tick a checkbox and a rocket blasts off from it, up past the list, and bursts into a firework. |
| [Coins Into Total](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/coin-drop-into-total) | `antics-ui/coin-drop-into-total` | A money box around your total. |
| [Confetti That Lands](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/confetti-lands-on-ui) | `antics-ui/confetti-lands-on-ui` | A small burst of paper confetti leaves the thing you just finished, flutters down and comes to rest on the top edges of the real cards and buttons around it. |
| [Cracking Egg](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mystery-egg-crack) | `antics-ui/mystery-egg-crack` | A speckled egg that rocks when you brush it. |
| [Crumple and Toss](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/task-row-crumple-toss) | `antics-ui/task-row-crumple-toss` | Tick a task and its row crumples into a paper ball that sails into your counter, which bounces as it lands. |
| [Final Task Gong](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/final-task-gong) | `antics-ui/final-task-gong` | A gong on a lacquered stand rises from behind your card when the last task is done and a mallet gives it one big strike. |
| [First Project Ribbon](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/first-project-ribbon-cut) | `antics-ui/first-project-ribbon-cut` | A satin ribbon with a bow is tied across your card and a pair of scissors waits on it. |
| [First Sale Bell](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/first-sale-bell-ring) | `antics-ui/first-sale-bell-ring` | A brass shop bell hangs from an iron bracket on the corner of your card. |
| [Growing Streak Flame](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/streak-flame-grow) | `antics-ui/streak-flame-grow` | A flame beside your streak count that gets taller every day and throws a shower of sparks at milestones. |
| [Holographic Badge Tilt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rare-badge-holo-tilt) | `antics-ui/rare-badge-holo-tilt` | A foil sheen for achievement badges. |
| [Membership Tree Rings](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/anniversary-tree-rings) | `antics-ui/anniversary-tree-rings` | A "member since" badge drawn as a tree cross-section. |
| [Milestone Digit Balloons](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/milestone-number-balloons) | `antics-ui/milestone-number-balloons` | The digits of your milestone blow up into big foil balloons tied to the card with string. |
| [Neon Live Sign](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/live-status-neon-flicker) | `antics-ui/live-status-neon-flicker` | On launch the "Live" status badge stutters on like a neon tube, then holds a steady glow that falls softly on its neighbours. |
| [Odometer Counter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/counter-odometer-roll) | `antics-ui/counter-odometer-roll` | A stat whose digits roll like a mechanical odometer. |
| [Paper Plane Submit](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/submit-button-paper-plane) | `antics-ui/submit-button-paper-plane` | Press the button and a sheet slides out of it with the label on it, folds itself into a paper plane, loops the loop and flies off through the top corner. |
| [Pen-Stroke Strikethrough](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/strikethrough-pen-stroke) | `antics-ui/strikethrough-pen-stroke` | A hand-drawn ink line scribbles across a finished task, with a different wobble every time. |
| [Praise Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/praise-sticker-slap) | `antics-ui/praise-sticker-slap` | A round sticker is slapped onto a corner of a teammate's message or card at a slight angle, and the card gives a little under the press. |
| [Pull the Ribbon](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/gift-box-ribbon-pull) | `antics-ui/gift-box-ribbon-pull` | A wrapped present with a big bow. |
| [Receipt Printout](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/receipt-printer-roll) | `antics-ui/receipt-printer-roll` | A narrow paper receipt quietly prints out of the pay button with the line items and total, and hangs there. |
| [Scratch to Reveal](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/scratch-card-reveal) | `antics-ui/scratch-card-reveal` | A layer of scratch-off foil covers a reward or result. |
| [Sealed Order Box](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/order-box-tape-seal) | `antics-ui/order-box-tape-seal` | A cardboard box that packs itself when the order is confirmed: the things drop in, the flaps fold shut, tape runs along the seam and the label slaps on. |
| [Share the Cake](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/anniversary-cake-slice-share) | `antics-ui/anniversary-cake-slice-share` | A frosted cake, ready cut. |
| [Thumbtack Pin](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pin-item-thumbtack) | `antics-ui/pin-item-thumbtack` | Pinning an item pushes a thumbtack into its card: the card dips under the push, then swings from the tack until it hangs straight again. |
| [Weekly Constellation](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/weekly-dots-constellation) | `antics-ui/weekly-dots-constellation` | A week of day dots for a streak or daily goal. |

</details>

<details>
<summary><b>Cursor & element toys</b> (52): Buttons, cursors and text with a bit of physics.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [Balloon Hold Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/balloon-hold-button) | `antics-ui/balloon-hold-button` | Hold to confirm, by blowing up a balloon. |
| [Capsule Machine](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/capsule-machine) | `antics-ui/capsule-machine` | A capsule machine with your team or contributors in it. |
| [Card Tower](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/stackable-card-tower) | `antics-ui/stackable-card-tower` | Turns a grid of cards into solid blocks. |
| [Character Limit Jar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/char-limit-fill-jar) | `antics-ui/char-limit-fill-jar` | A character counter you can see. |
| [Comet Dust Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/comet-dust-trail) | `antics-ui/comet-dust-trail` | Sparks shed by the cursor fall under gravity, bounce once on the top edges of the real cards and buttons inside the wrapped area and rest there, glowing, until they fade. |
| [Creeping Vines](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/idle-vine-growth) | `antics-ui/idle-vine-growth` | Leave the wrapped card alone and two vines creep out of its bottom-left corner and along its border, putting out leaves and the odd flower. |
| [Crowd Wave](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crowd-wave) | `antics-ui/crowd-wave` | Your team or contributors, sitting in a stadium stand. |
| [Daylight Hourglass Flip](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/daylight-hourglass-flip) | `antics-ui/daylight-hourglass-flip` | An hourglass stands on a card, holding as much sand as there is daylight left today. |
| [Deep Keycap Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/deep-keycap-button) | `antics-ui/deep-keycap-button` | A button that is a tall keycap with real travel. |
| [Domino Topple Text](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/domino-topple-text) | `antics-ui/domino-topple-text` | The letters of a line stand like dominoes. |
| [Drum Pad Buttons](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/drum-pad-buttons) | `antics-ui/drum-pad-buttons` | A group of buttons that is a drum machine. |
| [Duckling Row](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/duckling-row-follower) | `antics-ui/duckling-row-follower` | A row of ducklings decides your pointer is their mother. |
| [Elastic Tail Cursor](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/elastic-tail-cursor) | `antics-ui/elastic-tail-cursor` | A string of beads with a charm on the end, tied to your pointer. |
| [Face Pit](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/face-pit) | `antics-ui/face-pit` | Profile pictures as bouncy balls in a box, for a team, contributors or sponsors. |
| [Falling Deleted Letters](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/falling-deleted-letters) | `antics-ui/falling-deleted-letters` | Characters you remove with Backspace, Delete or cut drop out of the wrapped text field, tumble and pile up just below it. |
| [Fetch Companion](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/fetch-ball-companion) | `antics-ui/fetch-ball-companion` | A puppy sits at the bottom of the page with a ball. |
| [Flashlight Reveal](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/flashlight-reveal-panel) | `antics-ui/flashlight-reveal-panel` | Keeps a panel in the dark except for a soft pool of light that trails the pointer and shows the content underneath. |
| [Footprint Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/footprint-step-trail) | `antics-ui/footprint-step-trail` | Someone invisible walks under your pointer, leaving left and right footprints that turn with your path. |
| [Googly Eyes Avatar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/googly-eyes-avatar) | `antics-ui/googly-eyes-avatar` | Sticks a pair of googly eyes on any avatar or image. |
| [Ink Ribbon Trail](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ink-ribbon-trail) | `antics-ui/ink-ribbon-trail` | Your pointer becomes a broad calligraphy pen. |
| [Ink Splat Click](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ink-splat-click) | `antics-ui/ink-splat-click` | Every click throws a wet ink splat on the page: it bursts, runs down in drips and dries away. |
| [Iron Filings Field](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/iron-filings-field) | `antics-ui/iron-filings-field` | The background of the wrapped area is strewn with iron filings that turn to lie along the magnetic field between the cursor and the real buttons, which act as fixed magnets. |
| [Jelly Press Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/jelly-press-button) | `antics-ui/jelly-press-button` | Wrap any real button and it squashes under the press, then wobbles like set jelly on release, leaning away from the spot you pressed. |
| [Lanyard ID Badge](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/lanyard-id-badge) | `antics-ui/lanyard-id-badge` | An ID badge hanging from a printed lanyard. |
| [Loose Dot Heading](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tittle-ball-heading) | `antics-ui/tittle-ball-heading` | The dot on every i and j, and every full stop, is a loose ball. |
| [Melting Letters](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/melting-letter-drip) | `antics-ui/melting-letter-drip` | Rest the pointer on a word and its letters soften, sag and run in glossy drips until they are a puddle on the line. |
| [Peel-Away Sticker](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/peel-sticker-card) | `antics-ui/peel-sticker-card` | Turns an image or card into a sticker with one corner slightly lifted. |
| [Photo Line](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/photo-line) | `antics-ui/photo-line` | Photos of your team or contributors, pegged to a string. |
| [Piano Navbar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/piano-key-navbar) | `antics-ui/piano-key-navbar` | A navigation bar that is a piano. |
| [Plucked Rope Text](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/plucked-rope-text) | `antics-ui/plucked-rope-text` | A line of text strung on an invisible rope. |
| [Plunger Launch Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/plunger-launch-button) | `antics-ui/plunger-launch-button` | Your button stands on a big coil spring with a ball resting on top. |
| [Pointer Chaser Critter](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pointer-chaser-critter) | `antics-ui/pointer-chaser-critter` | A small winged puffball naps in the corner of the wrapped area. |
| [Pond Ripple Click](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ripple-pond-click) | `antics-ui/ripple-pond-click` | Every click or tap inside the wrapped area drops a stone: rings spread from that point, and the real cards and buttons bob and tip as each wavefront passes under them. |
| [Popcorn Click](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/popcorn-kernel-click) | `antics-ui/popcorn-kernel-click` | Press a button and it pops corn: kernels jump out, burst in the air, bounce and pile up along the bottom of the page. |
| [Pull Cord Lamp](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pull-cord-lamp) | `antics-ui/pull-cord-lamp` | A lamp hangs from a navbar on its flex, with a pull cord. |
| [Ratchet Dial Knob](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/ratchet-dial-knob) | `antics-ui/ratchet-dial-knob` | A big rotary knob on a toothed wheel, with a sprung pawl that rides over every tooth. |
| [Rolling Marble Radio](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rolling-marble-radio) | `antics-ui/rolling-marble-radio` | A radio group with one glass marble. |
| [Rubber Sheet Image](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rubber-sheet-image) | `antics-ui/rubber-sheet-image` | An image made of rubber. |
| [Scatter Heading](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/scatter-reassemble-heading) | `antics-ui/scatter-reassemble-heading` | Swipe through a heading and the letters you hit are knocked flying in bright colours. |
| [Scroll Wind Sway](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/scroll-wind-sway) | `antics-ui/scroll-wind-sway` | A scroll box whose cards hang from their top edge like signs in a breeze. |
| [Shake-to-Develop Photo](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/shake-develop-photo) | `antics-ui/shake-develop-photo` | An instant photo slides out blank and develops slowly, first the shadows, then the colour. |
| [Sloshing Liquid Slider](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sloshing-liquid-slider) | `antics-ui/sloshing-liquid-slider` | A real range input drawn as a glass tube of liquid with a plunger for a thumb. |
| [Spin Coin Avatar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spin-coin-avatar) | `antics-ui/spin-coin-avatar` | An avatar struck on a heavy coin. |
| [Spray Graffiti](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/spray-graffiti-overlay) | `antics-ui/spray-graffiti-overlay` | A shelf of spray cans under your UI. |
| [Sticky Gum Button](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/sticky-gum-button) | `antics-ui/sticky-gum-button` | Somebody left chewing gum on this button. |
| [Throwable Chips](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/throwable-tag-chips) | `antics-ui/throwable-tag-chips` | Tag chips you can pick up and flick. |
| [Topple Avatar Stack](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/topple-avatar-stack) | `antics-ui/topple-avatar-stack` | An overlapping avatar stack made of coins. |
| [Tossable Toasts](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/toast-toss-dismiss) | `antics-ui/toast-toss-dismiss` | Toast notifications you get rid of by throwing them. |
| [Typewriter Input](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/typewriter-carriage-input) | `antics-ui/typewriter-carriage-input` | A text field that is a whole typewriter. |
| [Weighted Lever Toggle](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/weighted-lever-toggle) | `antics-ui/weighted-lever-toggle` | A switch that is a heavy lever. |
| [Window Blind Pull](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/window-blind-pull) | `antics-ui/window-blind-pull` | A slatted blind hangs over a panel with the sun coming through it, at an angle that follows the time of day. |
| [Xylophone Rows](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/xylophone-list-rows) | `antics-ui/xylophone-list-rows` | A list whose rows are the bars of a xylophone, long and low at the top, short and high at the bottom. |

</details>

<details>
<summary><b>Easter eggs & pets</b> (27): Hidden triggers, retro modes and a creature for your navbar.</summary>

| Component | Import | What it does |
| --- | --- | --- |
| [CRT Scanline Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crt-scanline-mode) | `antics-ui/crt-scanline-mode` | Typing a secret word turns whatever you wrap into an old tube screen: scanlines, an aperture mask, glass glare, colour fringing on the text and a slow rolling band. |
| [Cat Nap Card](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cat-nap-card) | `antics-ui/cat-nap-card` | A cat sleeps curled up on top of a card. |
| [Cheat Code HUD](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cheat-code-hud) | `antics-ui/cheat-code-hud` | A secret key sequence slides an arcade HUD out from the top edge of whatever you wrap. |
| [Colour Word Flood](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/colour-word-flood) | `antics-ui/colour-word-flood` | Type a colour name such as "teal" and a wave of paint spreads out from the cursor, recolouring the accent of whatever you wrap: buttons, links, highlights. |
| [Cookie Banner Jar](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/cookie-banner-jar) | `antics-ui/cookie-banner-jar` | A cookie banner with a biscuit jar on top. |
| [Crab Scuttle Border](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/crab-scuttle-border) | `antics-ui/crab-scuttle-border` | A crab scuttles along the top of a card and puts its claws up at the cursor. |
| [Desk Plant Growth](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/desk-plant-growth) | `antics-ui/desk-plant-growth` | A potted plant stands on the top edge of a card and grows one leaf for each bit of activity your app reports, flowering when it is fully grown. |
| [Drop-Down Page Terminal](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dropdown-page-terminal) | `antics-ui/dropdown-page-terminal` | A console on a pull cord. |
| [Dungeon Map Sitemap](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/dungeon-map-sitemap) | `antics-ui/dungeon-map-sitemap` | A secret word draws your sitemap over the wrapped area as a character-cell dungeon. |
| [Frog Lily Hop](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/frog-lily-hop) | `antics-ui/frog-lily-hop` | A frog treats the tops of your cards as lily pads. |
| [Gecko Wall Cling](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/gecko-wall-cling) | `antics-ui/gecko-wall-cling` | A gecko clings to the outside edge of a card and dashes round it. |
| [Goldfish Bowl Corner](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/goldfish-bowl-corner) | `antics-ui/goldfish-bowl-corner` | A round goldfish bowl stands on the corner of a card and the fish follows the cursor around the glass. |
| [Grid Snake Game](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/grid-snake-game) | `antics-ui/grid-snake-game` | A secret word starts a game of snake in the real cells of any grid you wrap, such as an activity heatmap. |
| [Hedgehog Curl Roll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hedgehog-curl-roll) | `antics-ui/hedgehog-curl-roll` | A hedgehog trundles along the edge of a footer and curls into a ball when the cursor comes close. |
| [Hidden Item Hunt](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/hidden-item-hunt) | `antics-ui/hidden-item-hunt` | Tucks a handful of tiny objects behind the real buttons, headings and tiles of whatever you wrap, with only a tip showing. |
| [Mirror World Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/mirror-world-mode) | `antics-ui/mirror-world-mode` | Type the app's name backwards and whatever you wrap swings round like a door and stays mirrored, left to right. |
| [Navbar Pet Creature](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/navbar-pet-creature) | `antics-ui/navbar-pet-creature` | A small sprout-headed creature lives on the top edge of your navbar. |
| [Nineties Homepage Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/nineties-homepage-mode) | `antics-ui/nineties-homepage-mode` | A faint switch hides in the bottom-right corner of whatever you wrap. |
| [Owl Watch Eyes](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/owl-watch-eyes) | `antics-ui/owl-watch-eyes` | An owl on the corner of a card never takes its eyes off the cursor. |
| [Page Barrel Roll](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/page-barrel-roll) | `antics-ui/page-barrel-roll` | Press R twice and whatever you wrap spins through one full turn, shrinking just enough that its corners stay inside its own box. |
| [Paper Crumple Page](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/paper-crumple-page) | `antics-ui/paper-crumple-page` | Type "paper" and the page turns into a sheet with a loose corner. |
| [Pet Rock Paperweight](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/pet-rock-paperweight) | `antics-ui/pet-rock-paperweight` | A pet rock with googly eyes looks out of its box. |
| [Rage Click Soother](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/rage-click-soother) | `antics-ui/rage-click-soother` | Notices four quick, frustrated presses on the same element and answers with a slow breathing ring around it, a soft ripple under every further press and a short apology that fades by itself. |
| [Retro Window Chrome](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/retro-window-chrome) | `antics-ui/retro-window-chrome` | Type "retro" and every card you wrapped becomes a window from an old computer, with its own heading in the title bar. |
| [Tape Tracking Mode](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/tape-tracking-mode) | `antics-ui/tape-tracking-mode` | A video player with a cassette half in the slot. |
| [Top-of-Hour Cuckoo](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/top-of-hour-cuckoo) | `antics-ui/top-of-hour-cuckoo` | A tiny hatch sits on the top edge of a card. |
| [Zero Gravity Float](https://github.com/sumithprabhu/antics/tree/main/packages/antics/src/components/zero-gravity-float) | `antics-ui/zero-gravity-float` | Type "float" and the real headings, buttons and pictures lift out of the page into space. |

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

### They helped make antics better

antics is made by [@sumithprabhu](https://github.com/sumithprabhu), with help from these people:

<p>
<a href="https://antics-ui.vercel.app/api/people?n=0&go=1"><img src="https://antics-ui.vercel.app/api/people?n=0" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=1&go=1"><img src="https://antics-ui.vercel.app/api/people?n=1" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=2&go=1"><img src="https://antics-ui.vercel.app/api/people?n=2" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=3&go=1"><img src="https://antics-ui.vercel.app/api/people?n=3" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=4&go=1"><img src="https://antics-ui.vercel.app/api/people?n=4" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=5&go=1"><img src="https://antics-ui.vercel.app/api/people?n=5" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=6&go=1"><img src="https://antics-ui.vercel.app/api/people?n=6" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=7&go=1"><img src="https://antics-ui.vercel.app/api/people?n=7" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=8&go=1"><img src="https://antics-ui.vercel.app/api/people?n=8" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=9&go=1"><img src="https://antics-ui.vercel.app/api/people?n=9" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=10&go=1"><img src="https://antics-ui.vercel.app/api/people?n=10" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=11&go=1"><img src="https://antics-ui.vercel.app/api/people?n=11" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=12&go=1"><img src="https://antics-ui.vercel.app/api/people?n=12" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=13&go=1"><img src="https://antics-ui.vercel.app/api/people?n=13" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=14&go=1"><img src="https://antics-ui.vercel.app/api/people?n=14" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=15&go=1"><img src="https://antics-ui.vercel.app/api/people?n=15" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=16&go=1"><img src="https://antics-ui.vercel.app/api/people?n=16" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=17&go=1"><img src="https://antics-ui.vercel.app/api/people?n=17" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=18&go=1"><img src="https://antics-ui.vercel.app/api/people?n=18" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=19&go=1"><img src="https://antics-ui.vercel.app/api/people?n=19" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=20&go=1"><img src="https://antics-ui.vercel.app/api/people?n=20" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=21&go=1"><img src="https://antics-ui.vercel.app/api/people?n=21" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=22&go=1"><img src="https://antics-ui.vercel.app/api/people?n=22" height="56" alt="A contributor"></a> <a href="https://antics-ui.vercel.app/api/people?n=23&go=1"><img src="https://antics-ui.vercel.app/api/people?n=23" height="56" alt="A contributor"></a>
</p>

Get a pull request merged and your picture joins them, here and on [the site](https://antics-ui.vercel.app/#people).

## License

[MIT](https://github.com/sumithprabhu/antics/blob/main/LICENSE)
