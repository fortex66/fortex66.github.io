# Eonsang Son — Factory Road

Watch a bare body become a finished car as you explore eleven projects in manufacturing software, automation and applied AI. The tour starts at PLC AI Studio and moves from my current work to earlier projects.

| Period | Career chapter | Project models | Projects |
| --- | --- | --- | --- |
| [2025–Present](https://fortex66.github.io/#cell/sl) | SL Corporation | PLC engineering cell, local LLM console, headlamp line, vision alignment cell and dispensing robot | 01–05 |
| [2020–2023 and a 2024 contract](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | Water treatment SCADA, embedded control board and PLC visualization console | 06–08 |
| [2018–2025](https://fortex66.github.io/#cell/undergraduate) | University Years | Battery test bench, trip planning map and hydroponic growing rack | 09–11 |

## Exploring the factory

- **ROAD** follows one car on a single autonomous mobile robot (AMR). Scroll down, swipe up or use the arrow keys to go forward. Each wheel gesture advances one station, with time for the part to settle before the next move. Reverse direction to undo the last assembly steps. Click any of the eleven marks to jump to a station, or use Home and End to reach the first and last. The name at the top restarts the tour.
- **Explore project** opens the notes, system diagram, role and tools. Choose **Inspect in 3D** for a close-up with simulated sensor readings. The close-up controls stay within that career period. **Back to Road** takes you to the same project on the full route.
- **OVERVIEW** looks down on the same assembly line. Scroll through the stops from above. Select a station to open it on ROAD or choose a date to visit the start of that chapter.
- **LIST** groups projects by career chapter. Select a title to read the notes or **Inspect** to see the equipment.
- **ABOUT** covers professional experience, education and contact links.

The address bar stores the view. [Water Treatment SCADA](https://fortex66.github.io/#road/water) opens at the sixth bay, and [its inspection view](https://fortex66.github.io/#project/water) shows the animated console. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. The water plant shows simulated measurements on its SCADA screen. The battery bench tracks charge, discharge and current direction.

The assembly stages are a visual guide to the tour. The project notes describe my actual work at each stop. In ROAD, a travelling optical gauge scans the bare body. Robots fit seats and lamps, overhead vacuum grippers lower the glass, and side fixtures position the doors. The car receives its mirrors and liftgate before the front and rear wheels meet the five-spindle tightening tools. At the light booth, the tools retract, the lamps come on and the camera moves closer to the finished car.

The grippers and their parts use the same position along the line, so they stay together when the direction changes. One normal wheel step takes about 1.7 seconds to complete the fitting. A reverse gesture can interrupt the move immediately. Direct jumps over multiple stations use a faster camera transition.

OVERVIEW uses an orthographic camera above the same Three.js models. It hides the roof and aligns the stations with eleven controls, left to right in landscape and top to bottom in portrait. Changing views preserves the selected stop. ROAD builds nearby equipment as needed and reuses it for close-ups.

The first frame is a compressed render of the same Three.js scene. The project notes and progress marks work while the local modules load. Repeated robot arms share geometry. The renderer caches reflections and shadows and adapts resolution to frame time. It suspends drawing in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

## Accessibility

Each period and project has a keyboard-accessible button. The motion control pauses ambient movement. Reduced motion also disables camera easing. The text views load directly without downloading the 3D engine. With WebGL unavailable, the poster, progress marks, date buttons and project notes remain available.

## Development

```sh
npm run build
node tests/road.mjs
npm run preview
```

Open `http://localhost:4173/dist/` to inspect the build. The build script verifies static assets, regenerates hashed CSS and JavaScript entry points and adds version identifiers to imports from `twin/`. Commit the updated entry points and source files together for GitHub Pages. Older tracked bundles support clients with cached HTML.

With Python Playwright and Chromium installed, run the browser checks against the server.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
export PORTFOLIO_URL=http://localhost:4173/dist/
python3 tests/showcase.py
python3 tests/equipment.py
```

The checks cover camera framing, reversals and settling at 30, 60 and 120 simulated frames per second, all eleven projects, wheel gestures across chapter boundaries, touch and keyboard navigation, responsive layouts, reversible car assembly, tool placement, overhead camera alignment, lazy model creation, animated equipment, sensor anchors, project notes, direct links, browser history, reduced motion, image requests and WebGL fallback. Set `SCREENSHOT_DIR` to keep the captures in a specific directory.
