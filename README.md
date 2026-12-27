# Eonsang Son — The Factory Road

One continuous conveyor runs through three factory cells. The three-dimensional scene presents eleven projects covering automation, industrial software, applied AI and web development. A compressed frame from the same scene appears while Three.js initializes.

| Cell | Career chapter | Project stations |
| --- | --- | --- |
| A · Cyan | SL Corporation | 01–05 |
| B · Amber | Industrial Automation Company | 06–08 |
| C · Violet | University Years | 09–11 |

Selecting a cell jumps to its first station. An elevated camera follows the inspection robot along the line and passes through a scanning gate between cells. Camera height, heading and viewing distance stay constant through the bends. Selecting a station brings the camera closer and displays its simulated signals.

## Four views

- **ROAD** follows the operator aisle. Scroll, drag or swipe to move continuously. The arrow buttons and Page Up / Page Down move one station at a time. Select a machine or choose **Explore project** to see its simulated signals. **Project notes** opens the full description. Choose **Next project** to stay in the inspection view, or **Back to road** to resume the tour.
- **OVERVIEW:** the same factory viewed from above, with eleven selectable station markers. Selecting one returns to its exact point on ROAD.
- **LIST:** a direct, text-only index of every project. Open project details or use the adjacent road link to visit its station.
- **ABOUT:** identity, professional experience, education, and contact links.

The timeline marks each station at its actual distance along the conveyor. Arrow keys move along the route and Home/End reach its endpoints. In the inspection view, use Left and Right to change stations and Escape to return. Portrait layouts rotate the overview camera to fit the route vertically, with recent work at the top.

## Career sequence

The road and list share three career chapters: SL Corporation (2025.07–present), Industrial Automation Company (employment 2020.10–2023.06; contract work in 2024), and University Years (2018.03–2025.02). These periods overlap, so this is a career-chapter sequence, not a globally date-sorted list. Within a chapter, projects without confirmed dates retain an editorial order; no dates are invented. ForTex-Viewer is dated 2021 at the automation company. Water Treatment SCADA is dated 2024.06–2024.09 and placed in the automation company chapter as contract work commissioned by that company, after the employment period.

## Content and visuals

The factory is an illustrative digital twin. All readouts are local simulations, independent of actual factory networks, equipment and production data. The first gripper uses inverse kinematics to raise and lower the workpiece. Its grip state, part sensor and projected label positions follow the same cycle. Other stations illustrate each project's workflow, from validating a local model's tool call to monitoring charge and discharge cycles.

The hall, service racks, conveyors, inspection gates and equipment use procedural Three.js geometry. A cached directional depth map shadows the static structures. The lighting pass follows the inspection robot and reduces sampling on slower devices. The desktop and portrait placeholders are compressed stills rendered from the same scene with the HTML interface hidden. No project photographs or legacy recordings are requested.

All interface text and diagrams are English. Public project descriptions, roles, dates, collaborators, and links are preserved. Confidential automotive/process descriptions remain abstract. The university name is omitted; the Computer Science bachelor's degree and dates remain.

The navigation follows the user's description of Robin Payot's ROAD / OVERVIEW / LIST / ABOUT experience, adapted into a factory conveyor. No reference code or assets are used.

## Development

```sh
npm run preview
npm run build
```

The local preview uses port 4173. The build verifies `dist/` and regenerates hashed entry-point CSS/JS files. Commit source and matching bundles together for GitHub Pages; retain older tracked bundles for cached HTML.

Three.js is vendored locally. The page loads the renderer after the initial view has painted. Opening LIST or ABOUT directly skips the 3D download until a visitor navigates to the factory. Models are built on demand near the camera. OVERVIEW brings in all stations. The renderer uses instancing, material batches and locally generated reflection textures, with depth shading and resolution adjusted for frame time.

The scene entry imports the hall, services, transfer gates, robot, workcell, batching, lighting, optics and signal labels from `twin/`. The build adds a content revision to these module URLs. Keep the source modules and generated entry points together.

## Accessibility and fallback

The full portfolio remains available through LIST and ABOUT without WebGL. Equipment picking has equivalent HTML actions. Project dialogs restore focus. Overview markers and the progress slider are keyboard accessible. Reduced motion disables idle motion and easing; the ambient-motion control can also pause the scene. Rendering stops while content panels or dialogs are open, or when the tab is hidden.

## Verification

```sh
export CHROMIUM_PATH=/usr/bin/chromium SCREENSHOT_DIR=/absolute/path
python3 tests/showcase.py
python3 tests/equipment.py
```

Browser checks cover scrolling, dragging, keyboard controls, slider controls, cell shortcuts, camera distance on both bends, inspection zoom, all eleven overview markers, project dialogs, keyboard focus, responsive layouts, motion pause, the image allowlist, synchronized pick-and-place signals, deep links and WebGL fallback.
