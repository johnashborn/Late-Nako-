// node tools/report.js <level 1-3> [budgetMs]: solver time and result for each variant.
import { LEVELS } from '../src/levels/index.js';
import { solve } from './solve.js';

const n = Number(process.argv[2]), budgetMs = Number(process.argv[3] ?? 3000);
LEVELS[n - 1].slots.forEach((slot, s) => {
  const cells = slot.variants.map(({ def }) => {
    const t = performance.now(), r = solve(def, { budgetMs });
    return `${r ? r.length : 'NONE'}/${Math.round(performance.now() - t)}ms`;
  });
  console.log(`L${n} slot ${s + 1}: ${cells.join('  ')}`);
});
