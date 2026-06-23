# Four-Bar Mechanism Synthesis Tool

Interactive web tool for synthesising a four-bar linkage that passes through four user‑defined precision points, using a dyad‑based numerical method.

## Features
- Click on the canvas to place four precision points (P1…P4).
- Automatically solves for link lengths and ground pivot positions.
- Adjustable free angles (γ₁, γ₂) with an optimisation routine.
- Animated mechanism with branch selection, speed control, and coupler‑point trace.
- Pan (Space+drag / middle‑drag) and zoom (scroll / buttons).
- Displays Grashof condition, link‑length ratio, and positional errors.

## Files
- `index.html` – main structure and UI
- `style.css` – styling and layout
- `script.js` – all logic (dyad solver, animation, canvas interactions)

## Usage
1. Place all three files in the same folder.
2. Open `index.html` in any modern web browser (no server needed).
3. Click on the canvas to mark points (red circles). After placing exactly 4 points, click **Solve**.
4. Use the sliders to tweak γ₁ and γ₂, then click **Solve** again to update the mechanism.
5. Click **Optimise γ's** to automatically search for better free angles.
6. Use **Reset γ's** to return to the default angles (20°, 345°).
7. Animate with **Pause/Resume**, **Branch** toggle, and speed slider.

## Notes
- The mechanism is synthesised for the four given points using the prescribed angular differences φ₂=12°, φ₃=34°, φ₄=84° (fixed).
- The error panel shows how closely the coupler point passes through the selected points.

## License
"Public domain for educational use".

## Acknowledgments / Inspiration

This project was inspired by / based on:
  - The matlab code that was shared by professor Anupam Saxena, Indian Institute of Technology Kanpur.
  