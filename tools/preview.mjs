// node tools/preview.mjs preview.jpg: the link preview picture
import { open } from './shot.mjs';
const { p, close } = await open('?dev', 1200, 630); await p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 60000 });
await p.evaluate(() => { P.stop = 1; const f = document.getElementById('title'); f.querySelector('p').remove(); f.querySelector('button').style.display = 'none'; f.style.cssText = 'align-items:flex-start;padding:40px 0 0 34px'; f.querySelector('h1').style.cssText = 'font-size:150px;-webkit-text-stroke-width:22px'; for (let i = 0; i < 30; i++) P.tick(1 / 60); const c = P.gfx.cam; c.fov = 36; c.position.set(1.1, 3.1, -9); c.lookAt(1.1, 3.4, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); P.gfx.render(c.position.clone().set(0, 2, 6)); });
await p.screenshot({ path: process.argv[2], type: 'jpeg', quality: 88 }); await close();
