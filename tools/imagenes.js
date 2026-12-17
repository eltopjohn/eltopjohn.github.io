// node tools/imagenes.js — rehace assets/og-*.jpg (la vista previa de WhatsApp),
// assets/shot-*.jpg (las capturas, reducidas a 600 px) y assets/icon-180.png.
// Necesita playwright-core y un Chromium: en la máquina de desarrollo, el que
// monta scripts/store-screenshots/setup.sh del juego (cargar su env.sh antes).
const fs = require('fs');
const { chromium } = require('playwright-core');
const path = require('path');
const OUT = path.resolve(__dirname, '../assets');
// El repo del juego, de donde salen la mascota, el icono y las capturas de tienda.
const GAME = path.resolve(process.env.GAME || path.join(__dirname, '../../topgame'));
const TMP = require('os').tmpdir();

// El gráfico de Play conserva sus proporciones en la vista previa del enlace.
const og = lang => `<!doctype html><style>
  body{margin:0}img{width:1200px;height:630px;object-fit:cover;display:block}
</style><img src="file://${GAME}/screenshot_store/grafico-de-funciones/grafico-funciones-${lang}.png">`;

const img = (src, w, h) => `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#fff}img{display:block;width:${w}px;height:${h}px}</style><img src="file://${src}">`;

(async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const shoot = async (html, w, h, out, opts) => {
    const page = await browser.newPage({ viewport: { width: w, height: h } });
    const f = `${TMP}/_gen.html`;
    fs.writeFileSync(f, html);
    await page.goto('file://' + f);
    await page.waitForLoadState('networkidle');
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${out}`, ...opts });
    await page.close();
    console.log(out, Math.round(fs.statSync(`${OUT}/${out}`).size / 1024) + ' KB');
  };

  await shoot(og('es'), 1200, 630, 'og-es.jpg', { type: 'jpeg', quality: 88 });
  await shoot(og('en'), 1200, 630, 'og-en.jpg', { type: 'jpeg', quality: 88 });

  const SHOTS = ['01-isla', '02-pregunta', '05-laberinto'];
  for (const [lang, dir] of [['es', 'screenshot_store/iphone-69'], ['en', 'screenshot_store/english/iphone-69']]) {
    for (let i = 0; i < SHOTS.length; i++) {
      await shoot(img(`${GAME}/${dir}/${SHOTS[i]}.png`, 600, 1304), 600, 1304, `shot-${lang}-${i + 1}.jpg`, { type: 'jpeg', quality: 84 });
    }
  }

  await shoot(img(`${GAME}/assets/images/icon.png`, 180, 180), 180, 180, 'icon-180.png', { type: 'png' });
  await browser.close();
})();
