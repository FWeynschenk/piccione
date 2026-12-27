// node tools/check.mjs: a clumsy, a normal and a good bot each play the whole game, side by side
import { spawn } from 'node:child_process';
const r = await Promise.all([0.25, 0.6, 0.95].map(s => new Promise(done => { let o = ''; const c = spawn('node', ['tools/bot.mjs', s]); c.stdout.on('data', d => o += d); c.stderr.on('data', d => o += d); c.on('close', code => { console.log(o.trim().split('\n').slice(process.argv[2] ? -40 : -1).map(l => l.slice(0, 200)).join('\n'), o.match(/FAIL.*/g) || ''); done(code); }); }))); process.exit(r.some(Boolean) ? 1 : 0);
