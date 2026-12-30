# Models

The typewriter is written as a Python script for Blender 5.1. There is no hand-made .blend file.

- `typewriter.py` builds the machine. Every key, type bar, ribbon spool and the carriage is an object of its own, with its axis stored in the file. It also bakes the soft shadows on the desk
- `kit.py` holds the helpers for shapes, materials and light
- `pack.mjs` compresses the model and copies it into `public/desk`

One unit is 10 cm. The app reads the key names and axes from the model in `lib/machine.ts`.

```bash
blender -b --factory-startup -P typewriter.py
npm install --no-save @gltf-transform/cli sharp
node pack.mjs
```

The lettering uses Bahnschrift, which comes with Windows. The Hindi keys need Noto Serif Devanagari Bold, saved here as `nagari.ttf`.
