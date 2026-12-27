# Eonsang Son — The Factory Floor

A single cutaway factory presents eleven projects in manufacturing software, industrial automation, applied AI and web development. Choose a date range or a machine to open the first project from that part of my career.

| Period | Career chapter | Work area | Projects |
| --- | --- | --- | --- |
| [2025–Present](https://fortex66.github.io/#cell/sl) | SL Corporation | Robot, PLC and conveyor | 01–05 |
| [2020–2023 and a 2024 contract](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | Water treatment plant | 06–08 |
| [2018–2025](https://fortex66.github.io/#cell/undergraduate) | University Years | Battery test bench | 09–11 |

## Exploring the factory

- **FACTORY** shows the entire floor and all three periods at once. Portrait screens show the building from its short end with the dates alongside it.
- **Previous** and **Next project** move through all eleven projects in career order, including transitions between work areas. Left and Right do the same. The desktop progress bar also lets you jump to a specific project.
- **Project notes** opens a project's description, system diagram, role and tools. Escape closes the notes or returns from the project to the full floor. **Factory overview** returns at any point.
- **LIST** groups all projects by career chapter. Select a project title for its notes or **Inspect** to see its 3D model.
- **ABOUT** covers professional experience, education and contact links.

The address bar stores the selected view. For example, [Water Treatment SCADA](https://fortex66.github.io/#project/water) opens directly in the water treatment project. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. A rotating skimmer and a moving scope cursor distinguish the water plant and battery bench.

The first frame is a compressed render of the same Three.js factory. Both the timeline and the image are interactive while the local modules load. The three work areas share a floor, high windows, a crane and one logistics aisle. The remaining project equipment is built on first inspection. The renderer batches static geometry, caches shadows, and adapts resolution to frame time. It suspends drawing in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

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

The checks cover model picking, touch and keyboard navigation, responsive layouts, all eleven projects, animated equipment, sensor anchors, project notes, direct links, browser history, reduced motion, image requests and WebGL fallback. Set `SCREENSHOT_DIR` to keep the captures in a specific directory.
