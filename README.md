# Eonsang Son — The Factory Floor

A U-shaped conveyor connects eleven projects in manufacturing software, industrial automation, applied AI and web development. The first six stations run along the back of the building. Parts round the bend and return past the remaining five stations. Choose a date range to start at the first project of that period, or select any of the eleven machines to open its project directly.

| Period | Career chapter | Equipment on the floor | Projects |
| --- | --- | --- | --- |
| [2025–Present](https://fortex66.github.io/#cell/sl) | SL Corporation | PLC engineering cell, local LLM console, headlamp line, vision alignment cell and dispensing robot | 01–05 |
| [2020–2023 and a 2024 contract](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | Water treatment SCADA, embedded control board and PLC visualization console | 06–08 |
| [2018–2025](https://fortex66.github.io/#cell/undergraduate) | University Years | Battery test bench, trip planning map and hydroponic growing rack | 09–11 |

## Exploring the factory

- **FACTORY** shows the entire floor and all three periods at once. On a portrait screen the camera looks down the line from its short end. The dates sit below it on phones and beside it on wider tablets.
- Scroll, swipe, use the arrow keys or choose **Previous** and **Next project** to move one machine at a time within the selected period. The counter and desktop progress bar follow that period.
- Scroll and swipe gestures stop at the first and last project. Choose **Overview** at either end to return to the floor and pick another period.
- **Project notes** opens a project's description, system diagram, role and tools. Escape closes the notes or returns from the project to the full floor. **Factory overview** returns at any point.
- **LIST** groups all projects by career chapter. Select a project title for its notes or **Inspect** to see its 3D model.
- **ABOUT** covers professional experience, education and contact links.

The address bar stores the selected view. For example, [Water Treatment SCADA](https://fortex66.github.io/#project/water) opens directly in the water treatment project. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. The water plant shows simulated measurements on its SCADA screen. The battery bench tracks charge, discharge and current direction.

The first frame is a compressed render of the same Three.js factory. Both the timeline and the image are interactive while the local modules load. The three work areas share a 37.6 × 17 metre floor, a crane, a service aisle and a roller conveyor. Twelve carriers follow the same path as the straight and tapered rollers. Each turns with the track and passes under a scanner before exiting. The overview and close-ups share the same equipment. A few protective frames appear on closer inspection. The renderer batches static geometry, caches shadows, and adapts resolution to frame time. It suspends drawing in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

## Accessibility

Every selectable model has a keyboard-accessible button. The motion control pauses ambient movement. Reduced motion also disables camera easing. The text views load directly without downloading the 3D engine. If WebGL is unavailable, the dates, equipment and project links open the corresponding project notes in the text index.

## Development

```sh
npm run build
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

The checks cover all eleven model targets, wheel gestures, section boundaries, touch and keyboard navigation, responsive layouts, conveyor movement and return geometry, animated equipment, sensor anchors, project notes, direct links, browser history, reduced motion, image requests and WebGL fallback. Set `SCREENSHOT_DIR` to keep the captures in a specific directory.
