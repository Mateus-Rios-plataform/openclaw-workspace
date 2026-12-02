// Abre cada rota num navegador headless. Reprova: erro de console/JS, HTTP 5xx, tela vazia ou tela de erro.
const path = require('path')
const [base, outDir, ...routes] = process.argv.slice(2)
if (!routes.length) { console.log('FALHOU nenhuma rota informada'); process.exit(1) }
const { chromium } = require(path.join(process.env.WORKSPACE, '.tools/node_modules/playwright'))
const MIN_CHARS = Number(process.env.VERIFY_MIN_CHARS || 40)
;(async () => {
  const browser = await chromium.launch()
  let failed = 0
  for (const route of routes) {
    for (const [kind, viewport] of [['desktop', { width: 1280, height: 800 }], ['mobile', { width: 390, height: 844 }]]) {
      const page = await browser.newPage({ viewport })
      const errs = []
      page.on('pageerror', e => errs.push('pageerror: ' + e.message))
      page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text().split('\n')[0]) })
      page.on('response', r => { if (r.status() >= 400) errs.push('HTTP ' + r.status() + ' ' + r.url()) })
      await page.goto(base + route, { waitUntil: 'load', timeout: 60000 }).catch(e => errs.push(e.message.split('\n')[0]))
      await page.waitForTimeout(4000)
      // conta o texto da área principal; se não houver <main>, usa o body
      const text = (await page.evaluate(() => (document.querySelector('main') || document.body).innerText || '')).replace(/\s+/g, ' ').trim()
      if (text.length < MIN_CHARS) errs.push(`tela vazia (${text.length} caracteres na área principal)`)
      if (/Unexpected Application Error/i.test(await page.evaluate(() => document.body.innerText))) errs.push('tela de erro da aplicação')
      const name = route === '/' ? 'home' : route.replace(/^\/|\/$/g, '').replace(/\W+/g, '-')
      await page.screenshot({ path: path.join(outDir, `${name}-${kind}.png`) })
      if (route === routes[0]) await page.screenshot({ path: path.join(outDir, kind === 'desktop' ? 'preview.png' : 'mobile.png') })
      const uniq = [...new Set(errs)]
      console.log(`${uniq.length ? 'FALHOU' : 'OK    '} ${route} [${kind}]`)
      uniq.slice(0, 4).forEach(e => console.log('       ' + e.slice(0, 240)))
      if (uniq.length) failed++
      await page.close()
    }
  }
  await browser.close()
  process.exit(failed ? 1 : 0)
})().catch(e => { console.log('FALHOU verificador: ' + e.message); process.exit(1) })
