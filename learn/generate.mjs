// Run with Node after rebuilding trainer.wasm. The web page can show a complete
// example immediately, even on a phone that never runs a new training session.
import { readFileSync, writeFileSync } from 'node:fs';
import { train } from './engine.mjs';

const module = new WebAssembly.Module(readFileSync(new URL('trainer.wasm', import.meta.url)));
const seed = 42;
const history = [...train(module, seed)];
writeFileSync(new URL('example.json', import.meta.url), JSON.stringify({ seed, history }, null, 2) + '\n');
