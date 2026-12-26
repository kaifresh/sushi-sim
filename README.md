# Half Moon Sushi

A small sushi shop that runs itself, made to be shown on a screen inside a 3D printed sushi box. Each day lasts 12 minutes and the story lasts 20 days, then starts again with a new seed.

## Run it

    npm install
    npm run dev

Or, with [just](https://github.com/casey/just) installed, `just run`. `just` on its own lists the other commands.

For the installation, run `npm run build` then `npm run preview`, and open the page with `?kiosk` to hide the on-screen buttons. It needs no internet once built.

## The two buttons

Wire the physical buttons as a USB or Bluetooth keyboard: `G` is good, `B` is bad. Each press moves a counter by 0.1, between -1 and 1. Every notable good or bad event moves it 0.1 back towards 0. The lucky cat on the counter shows where it is.

Other keys: `D` shows moods, relationships and task queues. `H` hides or shows the on-screen buttons. `F` runs at 8x. `N` starts a new story.

The camera moves by itself between the whole shop and one person at work. To stay with somebody, click or tap them, or press `Tab` to go through the staff. `Esc`, or a click on empty floor, goes back to the whole shop.

Address options: `?day=5`, `?t=300` (seconds into the day), `?seed=7`, `?speed=4`, `?quality=low`. These, except `speed` and `quality`, replace the saved story.

## Where to change things

- `src/sim/config.js`: personalities, skills, relationships, temperaments, menu, prices
- `src/sim/scenarios.js`: the deck of daily conditions and good and bad events
- `src/sim/story.js`: Gary leaving, the fixed story beats, family dinner, endings
- `src/sim/lines.js`: what people say
- `src/sim/agent.js`: how people choose jobs, forget, argue and help
- `src/sim/layout.js`: the floor plan: fridges, prep board, stove and sink along one counter, the storeroom, the bench seat and its tables, and how people walk between them
- `src/sim/crowd.js`: elbow room, so people stand side by side and step around each other
- `src/view/face.js`: expressions, stubble, and the mouth shapes used for talking
- `src/view/wardrobe.js`: what each character looks like: hair, hats, clothes, shoes
- `src/view/face.js`: eyes, mouths and expressions
- `src/view/people.js`: how people and animals move and hold things
- `src/view/tools.js`: the things they hold

To see one scenario straight away, type `play('seagull')` in the browser console. The names are the `id`s in `scenarios.js`. It returns `false` if that scenario can't happen right now.

`src/sim` has no graphics in it, so whole stories can be run in a second or two:

    npm test
    npm run story          # one story, day by day
    npm run story -- 1 5   # five stories with the good button held down
