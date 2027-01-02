# Eonsang Son — Manufacturing Software Engineer

The [portfolio](https://fortex66.github.io/) opens in English on the first visit. Selecting KO or EN saves the language for future visits when local storage is available. A link with `?lang=ko` or `?lang=en` overrides the saved preference for that visit.

The site introduces my work in manufacturing software, education, four selected projects and three questions about manufacturing AI. The [full project history](https://fortex66.github.io/#history) has twelve entries. The tour follows one car through the same projects in assembly order. The home page, project notes, LIST and ABOUT work without downloading Three.js or the factory poster.

Use the sun or moon beside the language switch to change the theme on the home page, project notes, LIST and ABOUT. The first visit opens in dark mode. The browser remembers the choice when local storage is available. The 3D factory always uses its original dark lighting. Leaving the factory restores the reading theme.

## Updating the portfolio

Edit [data.js](data.js) before building. Language pairs use Korean first, then English.

- **Admission and career** — update `career.dgist.date` in both languages and set `upcoming` to false when enrollment is confirmed. The status never changes automatically. Home and ABOUT share the same records.
- **Projects** — edit `records` by ID. Use `featuredIds` for the four cards, `historyIds` for the newest-first list, and `eras[].projects` for the tour, map and line drawing. A new 3D stop also needs a machine in [scene.js](scene.js), an opposite bench, a sign, sensors and a corresponding assembly stage in [main.js](main.js).
- **Research interests** — edit both languages in `questions`. The introduction, section headings and site metadata are in [index.html](index.html).

| Period | Career chapter | Project models | Projects |
| --- | --- | --- | --- |
| [2018–2025](https://fortex66.github.io/#cell/undergraduate) | University Years | SmartFarm marketplace, JourneyMate travel community and a battery management board | 01–03 |
| [2020–2023 and a 2024 contract](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | ForTex-Viewer temperature monitoring, a textile dyeing controller and water treatment SCADA | 04–06 |
| [2025–2026](https://fortex66.github.io/#cell/sl) | SL Corporation | Dispensing robot, optical alignment cell, headlamp inspection, LabVIEW floor monitoring, MINI Countryman and PLC AI Studio | 07–12 |

## Exploring the factory

- [**ROAD**](https://fortex66.github.io/#road) follows one car on a single autonomous mobile robot (AMR). Scroll down, swipe up or use the arrow keys to go forward. Each wheel gesture advances one station, with time for the part to settle before the next move. Reverse direction to undo the last assembly steps. Click any of the twelve marks to jump to a station, or use Home and End to reach the first and last. The name at the top restarts the tour.
- **Left-hand equipment** is interactive. Click or tap a station or its hanging sign to watch the machine up close. Click again or press Escape to return to the car. At the last station, inspecting the equipment holds the car at the gate until you choose **Play drive-out**.
- **MINI Countryman** at [station 11](https://fortex66.github.io/#road/countryman) shows lamp inspection on both benches. In the [close-up](https://fortex66.github.io/#project/countryman), follow the horizontal gap and vertical flush measurements, jig adjustment, recheck, laser marking and MES entry. [One 13-second clock](twin/countryman.js) drives the equipment, HMI and three signals. Dimensions and part IDs are illustrative. The centre line fits the bumpers and withdraws the tools here.
- **Final inspection** starts only at station 12, PLC AI Studio. The wrist camera checks the lower flange, lamp pocket, pillar and roof rail. After each exposure, the panel compares the 3D distance between the white marks with the nominal dimension and tolerance in millimetres. Both limits count as **PASS**. The setpoints in [inspection.js](twin/inspection.js) are examples for this simulation.
- **Release** requires four passes. The checks take 9.6 seconds, followed by a 1.5-second pause to read the results. An out-of-tolerance reading shows **FAIL** in red. The camera finishes the remaining checks and the shutter stays closed on **HOLD**. Select **Reinspect** to start a fresh cycle.
- **Drive-out** starts automatically after the inspection on ROAD. The lift lowers, the shutter opens, and the camera follows the car outside before rising above the factory. Use **Skip to overview** during the drive to go straight to the map. To replay the sequence, open PLC AI Studio from OVERVIEW and choose **Play drive-out**.
- **Explore project** opens the notes, system diagram, role and tools. Choose **Inspect in 3D** for a close-up with simulated sensor readings. The close-up controls stay within that career period. **Back to Road** takes you to the same project on the full route.
- [**OVERVIEW**](https://fortex66.github.io/#overview) looks down on the same assembly line. Scroll through the stops from above. Select a station to open it on ROAD or choose a date to visit the start of that chapter.
- **LIST** groups projects by career chapter. Select a title to read the notes or **Inspect** to see the equipment.
- **ABOUT** covers professional experience, education and contact links.

Use **Return to portfolio** to resume reading at the same position and sort order. The address bar stores the view. [Water Treatment SCADA](https://fortex66.github.io/#road/water) opens at the sixth bay, and [its inspection view](https://fortex66.github.io/#project/water) shows the animated console. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. The water plant shows simulated measurements on its SCADA screen. The battery bench tracks charge, discharge and current direction.

Each project occupies both sides of the aisle. Click the equipment under a hanging sign to see it up close. Both sides share a simulation clock.

| Station | What to look for |
| --- | --- |
| EV Battery | The highlighted cell matches the voltage matrix. The graph shows the last 20 seconds of charging and discharging. |
| Embedded Control | A compact controller runs a programmable dyeing recipe. The rolls stop while the operator changes the next cycle. |
| Water SCADA | The three sight glasses match the plant diagram. The pumps change over when the PLC acknowledges the remote command. |
| Variable Control | The nozzle follows a curved seal path, stops dispensing and lifts for the return stroke. |
| Vision Active Align | Watch the robots nudge the lens, settle and capture four images. The target and offset displays follow each correction before the lens exchange. |

The assembly stages are a visual guide to the tour. The project notes describe my actual work at each stop. In ROAD, a travelling optical gauge scans the bare body. Robots fit seats and lamps, overhead vacuum grippers lower the glass, and side fixtures position the doors. The car receives its mirrors and liftgate before the front and rear wheels meet the five-spindle tightening tools. At the light booth, the tools retract, the lamps come on and the camera moves closer to the finished car.

The central line has eight rail-mounted assembly arms and twenty-nine auxiliary robots with locating jaws or optical probes. At the first and last stops, a viewfinder shows the vehicle from the left inspection wrist. The simulated camera holds still for each exposure. On departure, the carrier lowers into the deck, the tyres turn with the car's travel, and eleven shutter panels follow a curved overhead track. The camera follows the car outside and circles the delivery yard, passing the glazed walkway and solar canopies. Its final view matches the overhead projection so the roof dissolves in place to reveal the selectable line.

Seats, lamps, doors, windows and wheels start on padded stands. Grippers and overhead hoists move the same parts onto the car, so reversing the tour returns each part to its starting position. One normal wheel step takes about 1.7 seconds to complete the fitting. A reverse gesture can interrupt the move immediately. Direct jumps over multiple stations use a faster camera transition.

OVERVIEW uses an orthographic camera above the same Three.js models. It hides the roof and aligns the stations with twelve controls, left to right in landscape and top to bottom in portrait. Changing views preserves the selected stop. ROAD builds nearby equipment as needed and reuses it for close-ups.

On entering the tour, the first frame is a compressed render of the same Three.js scene. The project notes and progress marks work while the local modules load. Repeated robot arms share geometry. The renderer caches floor reflections and shadows, projects ceiling lights onto moving surfaces and adapts resolution to frame time. Only nearby left-hand stations animate on ROAD. Their electronic displays refresh at 12 Hz. Drawing pauses in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

## Accessibility

Each period and project has a keyboard-accessible button. If the device requests reduced motion, the tour starts paused and moves directly between stations. Press Play to animate the equipment, vehicle and camera together and enable automatic departure after the last inspection. Pause freezes the inspection and restores instant navigation. **Play drive-out** can run the final checks and departure while the rest of the tour stays paused. Reloading the page restores the device preference.

The text views load directly without downloading the 3D engine. With WebGL unavailable, the poster, progress marks, date buttons and project notes remain available.

## Development

```sh
npm run build
node tests/road.mjs
node tests/countryman.mjs
npm run preview
```

Open `http://localhost:4173/dist/` to inspect the build. The build script verifies static assets, regenerates hashed CSS and JavaScript entry points and adds version identifiers to imports from `twin/`. Commit the updated entry points and source files together for GitHub Pages. Older tracked bundles support clients with cached HTML.

With Python Playwright and Chromium installed, run the browser checks against the server.

```sh
export CHROMIUM_PATH=/usr/bin/chromium
export PORTFOLIO_URL=http://localhost:4173/dist/
python3 tests/home.py
python3 tests/theme.py
python3 tests/showcase.py
python3 tests/equipment.py
python3 tests/dispatch.py
```

The checks cover both languages, responsive home and history layouts, lazy 3D loading, lamp traceability, camera framing, reversals and settling at 30, 60 and 120 simulated frames per second, all twelve projects, wheel gestures across chapter boundaries, touch and keyboard navigation, responsive layouts, reversible car assembly, tool placement, shutter clearance, drive-out, replay, overhead camera alignment, lazy model creation, animated equipment, sensor anchors, project notes, direct links, browser history, reduced motion, image requests and WebGL fallback. Set `SCREENSHOT_DIR` to keep the captures in a specific directory.
