// Wraps assets/MuseBot.glb as base64 in musebot-model.js so index.html works from file:// (no server needed).
import { readFileSync, writeFileSync } from 'node:fs';
const b64 = readFileSync(new URL('../assets/MuseBot.glb', import.meta.url)).toString('base64');
writeFileSync(new URL('../musebot-model.js', import.meta.url), `window.MUSEBOT_GLB_B64="${b64}";\n`);
console.log('musebot-model.js written,', (b64.length / 1048576).toFixed(1), 'MB');
