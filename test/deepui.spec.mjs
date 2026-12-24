import { test, expect } from '@playwright/test';

const dir = 'packages/deepui/';
const mount = async (page, html) => {
  await page.setContent(`<!doctype html><html lang="es"><body>${html}</body></html>`);
  await page.addStyleTag({ path: dir + 'deepui.css' });
  await page.addScriptTag({ path: dir + 'deepui.js' });
  return page.locator('.dui-btn').first();
};

test('las clases de color, tamaño y forma se combinan', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-mint dui-lg dui-pill">Hola</button>');
  await expect(btn).toHaveCSS('background-color', 'rgb(95, 214, 176)');
  await expect(btn).toHaveCSS('min-height', '62px');
  await expect(btn).toHaveCSS('border-top-left-radius', '999px');
});
test('load espera la promesa y vuelve a su estado inicial', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-load" data-done="Guardado">Guardar</button>');
  await btn.evaluate(b => b.addEventListener('dui:action', e => e.detail.wait(new Promise(r => (window.finish = r)))));
  await btn.click();
  await expect(btn).toHaveAttribute('data-state', 'busy');
  await page.evaluate(() => window.finish());
  await expect(btn).toHaveAttribute('data-state', 'done');
  await expect(page.getByRole('status')).toHaveText('Guardado');
  await expect(btn).not.toHaveAttribute('data-state');
});
test('load se recupera si la promesa falla', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-load">Guardar</button>');
  await btn.evaluate(b => b.addEventListener('dui:action', e => e.detail.wait(Promise.reject(new Error('Sin red')))));
  await btn.click();
  await expect(page.getByRole('status')).toHaveText('Algo salió mal');
  await expect(btn).not.toHaveAttribute('data-state');
});
test('twice confirma solo con el segundo toque', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-twice">Eliminar</button>');
  await btn.evaluate(b => { window.n = 0; b.addEventListener('dui:confirm', () => window.n++); });
  await btn.click();
  await expect(btn).toHaveText('¿Seguro?');
  expect(await page.evaluate(() => window.n)).toBe(0);
  await btn.click();
  await expect.poll(() => page.evaluate(() => window.n)).toBe(1);
  await expect(btn).toHaveText('Eliminar');
});
test('hold confirma solo si se mantiene presionado', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-hold" data-hold="400">Borrar</button>');
  await btn.evaluate(b => { window.n = 0; b.addEventListener('dui:confirm', () => window.n++); });
  await btn.click();
  await page.waitForTimeout(600);
  expect(await page.evaluate(() => window.n)).toBe(0);
  await btn.press('Enter', { delay: 700 });
  expect(await page.evaluate(() => window.n)).toBe(1);
});
test('like cuenta y funciona en botones agregados después', async ({ page }) => {
  await mount(page, '');
  await page.evaluate(() => { document.body.innerHTML = '<button class="dui-btn dui-like" data-count="24">Me gusta</button>'; });
  const btn = page.locator('.dui-btn');
  await expect(btn).toHaveAttribute('aria-pressed', 'false');
  await btn.click();
  await expect(btn).toHaveAttribute('aria-pressed', 'true');
  await expect(btn).toHaveAttribute('data-count', '25');
  await btn.click();
  await expect(btn).toHaveAttribute('data-count', '24');
});
test('download muestra el avance', async ({ page }) => {
  const btn = await mount(page, '<button class="dui-btn dui-download">Descargar</button>');
  await btn.evaluate(b => DeepUI.progress(b, 40));
  await expect(btn).toHaveText('40%');
  await btn.evaluate(b => DeepUI.progress(b, 100));
  await expect(btn).toHaveText('Listo');
  await expect(btn).toHaveText('Descargar');
});
