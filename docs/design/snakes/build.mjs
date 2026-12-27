// node build.mjs -> ../snake_games_mockup.html (one file, ready to publish)
import fs from 'fs'; const f = n => fs.readFileSync(new URL(n, import.meta.url), 'utf8');
fs.writeFileSync(new URL('../snake_games_mockup.html', import.meta.url), f('page.html').replace('/*ENGINE*/', () => f('engine.js')).replace('/*LEVELS*/', () => f('levels.json')));
