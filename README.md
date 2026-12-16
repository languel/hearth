# Hearth

A mobile composition sketchbook for spoken stories. Tap Play score for a first pass, then change Dialogue to Spacious. Tap any cue to audition it alone. White marks the current cue, blue represents reading and copper represents instrumental music. Narrate uses browser speech synthesis. The device may use a network voice. No camera or microphone is needed.

## From text to sound

1. **Text and scenes.** Edit the story and separate scenes with blank lines. Sentence segmentation supplies the reading units. Comma-separated motif words override the automatic English repeated-word heuristic. The first matching entered word wins and its identity carries forward.
2. **Motif memory.** Each theme has a scale-degree contour and register in a G minor pentatonic setting. Soft and urgent vocabulary select 60 or 94 BPM around a neutral 72. This is a rule-based study. Try the same sentence with “whispered” and “ran”.
3. **Form.** An overture states the first motif. Dialogue answers sentences inside scenes. Spacious reserves replies for questions. A bridge introduces the next scene, and the coda recalls the opening. Questions rise and alternate returns stretch a note.
4. **Score.** Save score exports an ordered JSON array including passage text, sentence index, theme, mood, BPM, estimated duration in seconds and notes. Each note is [MIDI pitch, seconds from cue start, seconds held, velocity]. Playback can change without recomposing the piece.
5. **Interpretation.** In public/player.js the reading clock can follow speech completion or estimated reading time. During speech the drone recedes. The bowed reply takes over after speech ends. In engine/ensemble.ts mood affects bow contact, pressure and vibrato. Optional example gesture values affect drone gain, bow pressure and vibrato. Camera tracking stays outside this composition study.
6. **Rendering.** Web Audio runs the gaida drone and gadulka from languel/instruments-balkans at 2e6bde000df98eae7465f51db3f234c23bde7a99, based on Stephen Wu’s MIT-licensed instruments. See public/LICENSE. The vendored TypeScript is the runtime subset. To regenerate the committed browser bundle run
   ```
   npx esbuild@0.25.12 engine/ensemble.ts --bundle --minify --global-name=Folk --outfile=public/duo.js
   ```

## Run and publish

Serve with `python3 -m http.server 3000 --directory public`. Run `node --test score.test.cjs`. For the additional mobile smoke test install Playwright and set CHROME to a Chromium executable, then run `node mobile.cjs` against the local server.

Choose GitHub Actions as the Pages source in Settings → Pages. The workflow tests pull requests and main, then publishes only public/ on main. A manual run on main can also publish. Private repositories require a plan supporting Pages. Treat the deployed site as public. Edited stories stay in tab memory and are never committed by the player.
