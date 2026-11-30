# HIUS!? — style and interaction guide

Use this guide when adding pages or scenes to this project. Keep new work consistent with the existing experience while making deliberate choices for each scene.

## Essential restrictions

- Use a black background and white foreground elements. Grayscale may be used for shading, outlines and monochrome images; do not introduce colored accents, images or lighting.
- Build and run the experience locally unless the user explicitly asks for deployment.
- Keep copy minimal. Avoid adding unnecessary controls, explanations or decisions.
- Source third-party assets only when their license permits commercial use. Record sources and any required attribution in `docs/ASSET-CREDITS.md`; keep license files in the project. On-page credits are not required unless a particular license requires them.
- Before introducing new interactions, describe their behavior in `docs/INTERACTIONS.md`. Test the resulting interactions after implementation.

## Visual language

- The experience is a full-screen, black, minimal space. Objects and text float freely rather than sitting in cards or conventional page sections.
- Use white outlines for the flute and musical symbols. The flute is a genuine 3D model with an outline shader and a black interior; notes and clefs are flat 2D shapes.
- Keep the small `HIUS!?` mark at the upper left and `FLUTE SPACEMANIA` at the upper right of the first scene. Typography is monochrome, direct and sparse.
- The command input is compact, black/transparent, with a rounded white outline and no placeholder text. Enter submits it.
- The second universe uses three large “MONA LISA” lines: filled, outlined and thin, revealed in order. Einstein’s monochrome framed 3D portrait appears on the right, with “ALBERT ENSTEIN” at the bottom right.

## Interaction language

- Visible scene objects, including submitted text and “BLACK IS BORING” / “ЧТО СО МНОЙ?”, drift, can be grabbed and dragged, and carry momentum when released. Holding an object eases its motion toward rest. Hover alone should not change momentum.
- Objects that fully leave the viewport reappear from the opposite side. Keep their previous motion intact.
- Submitting ordinary text creates a flat draggable scene object at the position where it was typed; it initially moves upward. The special command `vortex` starts a vertical, force-driven funnel with a gradual start, stronger middle, restrained shake and a natural return to the saved arrangement and motion.
- Clicking Mona Lisa flies the camera forward into the second universe; surrounding elements respond and follow more slowly. Clicking Einstein returns. Dragging either portrait moves it without triggering its portal.
- Provide keyboard-accessible controls and respect reduced-motion preferences, except where the user explicitly requests the portrait transition to remain visible.
- Keep the scene responsive to viewport changes and usable with pointer and touch input. Do not use scrolling to zoom.

## Implementation references

- `index.html`, `style.css`: scene structure and presentation.
- `main.js`: scene objects, input, transitions and interaction handling.
- `motion.js`: reusable motion and vortex calculations.
- `tests/motion.test.js`: motion behavior tests; run with `node --test tests/motion.test.js`.
- `docs/INTERACTIONS.md`: detailed interaction contract.
- `docs/ASSET-CREDITS.md`: asset sources and licenses.
