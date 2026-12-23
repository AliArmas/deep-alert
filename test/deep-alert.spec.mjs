import { test, expect } from '@playwright/test';
import { createRequire } from 'node:module';

test.beforeEach(async ({ page }) => {
  await page.setContent('<!doctype html><html lang="es"><body><button id="b">x</button></body></html>');
  await page.addScriptTag({ path: 'dist/deep-alert.min.js' });
});
const open = (page, code) => page.evaluate(c => { window.r = null; Promise.resolve((0, eval)(c)).then(v => (window.r = v)); }, code);
const result = page => expect.poll(() => page.evaluate(() => window.r));

test('la alerta confirma y devuelve el resultado', async ({ page }) => {
  await open(page, `DeepAlert.alert({ type: 'success', title: 'Hola' })`);
  await expect(page.getByRole('dialog', { name: 'Hola' })).toBeVisible();
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await result(page).toMatchObject({ ok: true, reason: 'confirm' });
  await expect(page.locator('dialog')).toHaveCount(0);
});
test('Escape cierra sin confirmar', async ({ page }) => {
  await open(page, `DeepAlert.alert('Hola')`);
  await expect(page.locator('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await result(page).toMatchObject({ ok: false, reason: 'dismiss' });
});
test('valida el campo y no interpreta HTML', async ({ page }) => {
  await open(page, `DeepAlert.alert({ title: '<img src=x>', input: true, validate: v => v ? '' : 'Falta' })`);
  await page.getByRole('button', { name: 'Aceptar' }).click();
  await expect(page.getByRole('alert')).toHaveText('Falta');
  await expect(page.locator('dialog img')).toHaveCount(0);
  await page.locator('dialog input').fill('Ana');
  await page.keyboard.press('Enter');
  await result(page).toMatchObject({ ok: true, value: 'Ana' });
});
test('onConfirm: muestra el error y luego el resultado', async ({ page }) => {
  await open(page, `var n = 0; DeepAlert.alert({ title: 'Enviar', onConfirm: async () => { if (!n++) throw new Error('Sin red'); return { title: 'Enviado' }; } })`);
  const ok = page.getByRole('button', { name: 'Aceptar' });
  await ok.click();
  await expect(page.getByRole('alert')).toHaveText('Sin red');
  await ok.click();
  await expect(page.getByRole('heading', { name: 'Enviado' })).toBeVisible();
  await ok.click();
  await result(page).toMatchObject({ ok: true });
});
test('steps junta los valores', async ({ page }) => {
  await open(page, `DeepAlert.steps([{ title: 'A', input: true }, { title: 'B', input: true }])`);
  for (const v of ['1', '2']) { await page.getByRole('heading', { name: v === '1' ? 'A' : 'B' }).waitFor(); await page.locator('dialog input').fill(v); await page.keyboard.press('Enter'); }
  await result(page).toEqual({ ok: true, values: ['1', '2'] });
});
test('hold exige mantener presionado', async ({ page }) => {
  await open(page, `DeepAlert.alert({ title: 'Borrar', hold: 500, cancelText: 'No' })`);
  const b = page.getByRole('button', { name: 'Aceptar' });
  await b.click();
  await page.waitForTimeout(700);
  await expect(page.locator('dialog')).toBeVisible();
  await b.click({ delay: 900 });
  await result(page).toMatchObject({ ok: true });
});
test('toast: máximo, cierre y promesa', async ({ page }) => {
  await page.evaluate(() => { for (let i = 0; i < 8; i++) DeepAlert.info('n' + i, { duration: 0 }); });
  await expect(page.locator('.da-toast')).toHaveCount(5);
  await page.evaluate(() => DeepAlert.closeAll());
  await expect(page.locator('.da-toast')).toHaveCount(0);
  await page.evaluate(() => DeepAlert.promise(Promise.resolve(7), { loading: 'Carga', success: v => 'Listo ' + v, error: 'No' }));
  await expect(page.locator('.da-toast')).toContainText('Listo 7');
});
test('inglés y textos propios', async ({ page }) => {
  await open(page, `DeepAlert.config({ lang: 'en' }); DeepAlert.alert('Hi')`);
  await page.getByRole('button', { name: 'OK' }).click();
  await result(page).toMatchObject({ ok: true });
  await open(page, `DeepAlert.config({ text: { ok: 'Dale' } }); DeepAlert.alert('Hi')`);
  await expect(page.getByRole('button', { name: 'Dale' })).toBeVisible();
});
test('en el servidor importa y no falla', async () => {
  const { default: esm } = await import('../dist/index.mjs');
  const cjs = createRequire(import.meta.url)('../dist/index.cjs');
  for (const D of [esm, cjs, cjs.default]) {
    D.success('x').close();
    expect(await D.alert('x')).toMatchObject({ ok: false });
  }
});
