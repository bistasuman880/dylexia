# ReadBright

A dyslexia-friendly reading website, built for a hackathon.

- **3D intro (`index.html`, the home page)**: meet Sam, a young man with dyslexia, trying to read a chalkboard whose letters wobble and flip. Press **Help Sam read** to calm the letters.
- **Main site (`home.html`)**: a clear explanation of dyslexia (what it is and isn't, signs by age, diagnosis), what helps (grouped by type), three **reading games** (b/d/p/q, clap the syllables, rhyme time), and a **Reader** tool: paste text, then change the font, letter and word spacing, colours and reading ruler, split words into syllables, or have it read aloud.
- Demo **Log in / Sign up** stored in the browser (not a real account system).

## Run it locally

Needs [Node.js](https://nodejs.org). No packages to install.

```
node server.js
```

Then open `localhost:5173`.

## Credits

- 3D character and animations: [Mixamo](https://www.mixamo.com) (Remy; Thinking and Happy Idle motions), converted to one compressed `models/sam.glb`.
- 3D engine: [three.js](https://threejs.org), loaded from a CDN (needs an internet connection).
- Fonts: Atkinson Hyperlegible Next, Plus Jakarta Sans and Lexend from Google Fonts.
