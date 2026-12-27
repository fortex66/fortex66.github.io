# Eonsang Son — The Factory Floor

An interactive Three.js portfolio of eleven projects in manufacturing software, automation, applied AI and web development. The opening view shows three factory cells. Select any model or its label to explore a chapter of my career.

| Cell | Career chapter | Model | Projects |
| --- | --- | --- | --- |
| [A](https://fortex66.github.io/#cell/sl) | SL Corporation | Robot, PLC and conveyor | 01–05 |
| [B](https://fortex66.github.io/#cell/automation) | Industrial Automation Company | Water treatment plant | 06–08 |
| [C](https://fortex66.github.io/#cell/undergraduate) | University Years | Battery test bench | 09–11 |

## Exploring the factory

- **FACTORY** opens the full floor. Choose a cell to see its project menu, then switch cells directly using the bottom bar. The map fits the viewport and has no scroll or swipe navigation.
- **Project inspection** shows one machine and its simulated signals. Use **Project notes** to read about the project, role, tools and system architecture. Left, Right and **Next project** cycle within the current cell. Escape steps back from notes to the machine, the cell, then the full floor.
- **LIST** groups all projects by career chapter. Select a project title for its notes or **Inspect** to see its 3D model.
- **ABOUT** covers professional experience, education and contact links.

The address bar stores the selected view. For example, [Water Treatment SCADA](https://fortex66.github.io/#project/water) opens directly in the water treatment project. It was contract work in June–September 2024 for the automation company where I worked from October 2020 to June 2023.

## Scenes and data

All models are illustrative. The browser simulates each signal locally and has no connection to factory networks. The gripper uses inverse kinematics to lift and release a workpiece. The part sensor, grip state and projected labels follow the same cycle. A rotating skimmer and a moving scope cursor distinguish the water plant and battery bench.

The first frame is a compressed render of the map for either portrait or landscape screens. The interface is available while the local Three.js modules load. Only the three representative models appear on the map. The remaining project equipment is built on first inspection. The renderer batches static geometry, caches shadows, and adapts resolution to frame time. It suspends drawing in dialogs, text views and hidden tabs. Project photos and recordings are never requested.

## Accessibility

Every selectable model has a keyboard-accessible button. The motion control pauses ambient movement. Reduced motion also disables camera easing. The text views load directly without downloading the 3D engine. If WebGL is unavailable, visitors can use the same cell menus and read project notes over the static backdrop.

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
