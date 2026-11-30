# Interaction design

## Homepage

- The two project cards open Rainystadium and Flute Spacemania using normal mouse, touch, and keyboard navigation.

## Flute Spacemania
# Interaction design

The experience is one full-screen scene containing a flute, a framed Mona Lisa, musical notes, and treble and bass clefs. Both share the same interaction rules. The only other interactive elements are the source links in the footer.

- Idle: objects drift and tumble slowly with independent linear and angular momentum; objects wrap to the opposite edge only after their complete projected bounds leave the screen. Reduced-motion preference disables autonomous drift and limits motion after release.
- Pointer hover/move: the object beneath the pointer responds visually and the cursor changes; hovering does not alter momentum. The cursor indicates when an object can be grabbed. Moving over empty space does not affect object momentum.
- Pointer press and drag: the object follows pointer movement while its drift and spin ease naturally toward rest, tilts with the gesture, and does not trigger text selection. Releasing preserves the combined remaining drift and recent drag velocity; holding still lets the object settle. Pointer cancellation releases safely without an accidental impulse.
- Click/tap without a drag: the touched object receives a small, visible nudge and spin. Clicking empty space creates an outward impulse and deliberately eases excessive speed and spin toward their limits.
- Touch: one finger uses the same grab, drag, and release behavior. Two-finger pinch changes scene distance; releasing either touch ends the pinch safely.
- Wheel/trackpad: scrolling has no effect; the scene fits the viewport. Two-finger touch pinch still changes scene distance.
- Keyboard: the scene is focusable. Arrow keys nudge the selected object (flute by default); Tab switches objects while the scene is focused; Space nudges it; + and - zoom; Escape releases a grab. Standard Tab navigation remains available by moving focus with Shift+Tab or after the last object selection.
- Focus: the scene has an accessible name and concise keyboard instructions. Footer links retain normal focus, hover, keyboard activation and browser navigation.
- Resize: camera and layout adapt to viewport size without resetting object momentum. Objects wrap after they have fully left the viewport.
- Asset failure: show a short visible error rather than a permanent loading message; the rest of the scene remains usable.
- Object proximity: a soft separation impulse prevents objects from settling on top of one another. Each object's depth stays within 1.5 units of its starting depth, and it can move back from either limit.


- Typography: pointer movement and touch push nearby labels gently away and add a white glow; source links retain their normal behavior.



## Universe transitions and command line

- Click Mona Lisa to begin a roughly three-second flight through white streaks, followed by a landing shake and the sequential title reveal. Dragging it moves it instead of changing universes.
- Einstein's portrait uses the same hold, drag, inertia and wrapping behavior as the first universe's objects. Click it to play the flight in reverse and return. The focused canvas also accepts Enter to return.
- The command line accepts text and Enter sends a flat draggable scene object upward; empty submissions do nothing. Submitted messages keep drifting and wrapping until the page reloads.
- The commands `whoami` and `sudo` (with or without arguments) send their responses into the scene; `exit` returns to the homepage.
- The “BLACK IS BORING” text is a draggable flat object that drifts in the first universe. Reduced-motion settings shorten the flight and message animation.


- Entering vortex starts a force-driven vertical funnel for every visible scene object, including text and flat symbols. Forces build over 2.5 seconds, run for eight seconds total, then use damped spring forces to settle naturally back at their saved positions and rotations before resuming previous motion. The stronger wind is balanced by inward force to retain the funnel radius. Grabbing is paused until the return finishes.





- On the homepage, both project cards rotate with the pointer; they stay still on touch and when reduced motion is requested.

