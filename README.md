# Eonsang Son — The Factory Floor

Explore eleven projects in manufacturing software, industrial automation, applied AI and web development through an interactive automotive assembly hall. Choose a date to enter a chapter, or go directly to a project from **LIST**.

| Period | Career chapter | Project models | Projects |
| --- | --- | --- | --- |
| [2025–Present](https://fortex66.github.io/#cell/sl) | SL Corporation | PLC engineering cell, local LLM console, headlamp line, vision alignment cell and dispensing robot | 01–05 |
| [2020–2023 and a 2024 contract](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | Water treatment SCADA, embedded control board and PLC visualization console | 06–08 |
| [2018–2025](https://fortex66.github.io/#cell/undergraduate) | University Years | Battery test bench, trip planning map and hydroponic growing rack | 09–11 |

## Exploring the factory

- **FACTORY** looks down an assembly aisle. Select a body carrier or assembly cell for SL Corporation, a parts robot for industrial automation, or an inspection tunnel for the university projects. The same choices are available as date buttons on the left or below the scene.
- Drag the factory view to look around. Release to return to the starting view. Use the play control to pause or resume motion. Drag the time slider to pause at a particular point in the 24-second cycle.
- Scroll, swipe, use the arrow keys or choose **Previous** and **Next project** to move one machine at a time within the selected period. The counter and desktop progress bar follow that period.
- Scroll and swipe gestures stop at the first and last project. Choose **Overview** at either end to return to the floor and pick another period.
- **Project notes** opens a project's description, system diagram, role and tools. Escape closes the notes or returns from the project to the full floor. **Factory overview** returns at any point.
- **LIST** groups all projects by career chapter. Select a project title for its notes or **Inspect** to see its 3D model.
- **ABOUT** covers professional experience, education and contact links.

The address bar stores the selected view. For example, [Water Treatment SCADA](https://fortex66.github.io/#project/water) opens directly in the water treatment project. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. The water plant shows simulated measurements on its SCADA screen. The battery bench tracks charge, discharge and current direction.

The assembly hall is an original Three.js model created for navigation. Four platforms carry unfinished vehicle bodies through the center aisle. Seven autonomous mobile robots transport parts past ten assembly cells and two optical inspection tunnels. The blue route markings and sensor projections illustrate the traffic flow. The browser constructs the detailed project models the first time you enter each chapter.

The first frame is a compressed render of the same Three.js scene. The dates and station positions respond to input while the local modules load. Repeated parts share instanced geometry. The renderer caches reflections and shadows and adapts resolution to frame time. It suspends drawing in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

## Accessibility

Each period and project has a keyboard-accessible button. The motion control pauses ambient movement. Reduced motion also disables camera easing. The text views load directly without downloading the 3D engine. If WebGL is unavailable, the dates, equipment and project links open the corresponding project notes in the text index.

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

The checks cover the three chapter entrances, the timeline, all eleven project models, wheel gestures, section boundaries, touch and keyboard navigation, responsive layouts, vehicle motion, lazy model creation, animated equipment, sensor anchors, project notes, direct links, browser history, reduced motion, image requests and WebGL fallback. Set `SCREENSHOT_DIR` to keep the captures in a specific directory.
