import { parentPort } from 'node:worker_threads';
import { LEVELS } from '../src/levels/index.js';
import { solve } from '../tools/solve.js';

parentPort.on('message', ({ n, s, v }) => parentPort.postMessage({ s, v, inputs: solve(LEVELS[n].slots[s].variants[v].def) }));
