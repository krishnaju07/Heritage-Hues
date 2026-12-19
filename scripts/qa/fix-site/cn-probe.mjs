// QA helper: shows what the token-aware cn() keeps for class lists ("a b|c d" = two arguments).
import { cn } from '../../../src/utils/cn.js';

for (const c of process.argv.slice(2)) console.log(JSON.stringify(c), '=>', JSON.stringify(cn(...c.split('|'))));
