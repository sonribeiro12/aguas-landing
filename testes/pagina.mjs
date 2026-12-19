// Percorre a página como um cliente, com o CRM simulado. Uso: node testes/pagina.mjs [pasta das imagens] [endereço]
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(process.env.HOME + '/Vitrya-Automacao/runtime/')('playwright');
const pasta = process.argv[2], base = process.argv[3] || 'http://localhost:8766/';
const b = await chromium.launch({ channel: 'chrome' });
for (const [nome, width, height, falha] of [['celular', 390, 844, false], ['estreito', 320, 640, true], ['computador', 1440, 900, false]]) {
  const p = await b.newPage({ viewport: { width, height }, deviceScaleFactor: width < 500 ? 2 : 1, isMobile: width < 500, hasTouch: width < 500 });
  const erros = []; p.on('pageerror', e => erros.push(e.message));
  let corpo; await p.route('**/api/public-landing-aguas', r => {
    if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' } });
    corpo = r.request().postDataJSON(); return falha ? r.abort() : r.fulfill({ status: 201, json: { ok: true }, headers: { 'access-control-allow-origin': '*' } });
  });
  await p.goto(base + '?utm_source=meta&utm_campaign=teste', { waitUntil: 'networkidle' });
  const foto = async s => { if (pasta) await p.screenshot({ path: `${pasta}/${nome}-${s}.png` }); };
  await foto('1-abertura');
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, nome + ' rola de lado');
  await p.click('#enviar'); assert.equal(await p.textContent('#aviso'), 'Escreva seu nome e sobrenome.'); assert.equal(corpo, undefined);
  await p.locator('#nome').pressSequentially('Cliente de Teste'); await p.locator('#telefone').pressSequentially('65999990000');
  await p.locator('#idade').pressSequentially('31'); await p.locator('#renda').pressSequentially('3500');
  await p.click('#enviar'); assert.equal(await p.textContent('#aviso'), 'Marque a autorização para continuar.');
  await p.check('#autoriza'); await foto('2-preenchido'); await p.click('#enviar');
  await p.waitForSelector('#zap', { state: 'visible' });
  assert.deepEqual(corpo, { nome: 'Cliente de Teste', telefone: '65999990000', idade: 31, renda: 3500, autoriza: true, site: '', origem: { utm_source: 'meta', utm_campaign: 'teste' } });
  const link = new URL(await p.getAttribute('#zap', 'href'));
  assert.equal(link.origin + link.pathname, 'https://wa.me/5565943000040');
  assert.equal(link.searchParams.get('text'), 'Oi! Fiz o pré-cadastro do Águas do Cerrado.\nQuero simular.\n\nNome: Cliente de Teste\nIdade: 31 anos\nRenda: 3500 reais');
  await p.waitForTimeout(500); await foto('3-pronto');
  for (const id of ['#pronto-titulo', '#zap']) { const c = await p.locator(id).boundingBox(); assert.ok(c.y >= 0 && c.y + c.height <= height, `${nome}: ${id} fora da tela`); }
  await p.locator('#valor').fill('2000'); await p.locator('#anos').fill('10'); assert.equal(await p.textContent('#total'), 'R$ 240.000');
  await p.locator('.aluguel').scrollIntoViewIfNeeded(); await p.evaluate(() => scrollTo(0, 0));
  for (const i of await p.locator('img[loading=lazy]').all()) await i.scrollIntoViewIfNeeded();
  await p.waitForTimeout(400); if (pasta) await p.screenshot({ path: `${pasta}/${nome}-4-inteira.png`, fullPage: true });
  assert.deepEqual(erros, []); await p.close(); console.log(nome, 'ok');
}
await b.close();
