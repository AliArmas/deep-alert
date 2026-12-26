# deep-alert

**Hecho por el equipo de [DeepCode](https://deepcode.com.mx).**

Alertas y notificaciones animadas, con sonido y sin dependencias. Unos 9 KB con gzip.

**Demo:** prueba todas las funcionalidades en [deep-alert.deepcode.com.mx](https://deep-alert.deepcode.com.mx).

## Instalar

```bash
npm install deep-alert
```

```js
import DeepAlert from 'deep-alert';

DeepAlert.success('Entrada registrada', { text: '8:02 a.m.' });
```

O sin instalar nada:

```html
<script src="https://cdn.jsdelivr.net/npm/deep-alert@0.1"></script>
<script>DeepAlert.success('Hola');</script>
```

No hay que importar CSS: los estilos se agregan solos la primera vez.

## En tu framework

Se usa igual en todos, sin proveedores ni módulos extra. Probado con React 19, Next.js 16, Vue 3, Angular 22 y Svelte 5.

### React

```tsx
import DeepAlert from 'deep-alert';

export default function App() {
  async function borrar() {
    const { ok } = await DeepAlert.alert({
      type: 'warning',
      title: '¿Borrar el registro?',
      confirmText: 'Borrar',
      cancelText: 'Cancelar'
    });
    if (ok) DeepAlert.success('Registro borrado');
  }

  return <button onClick={borrar}>Borrar</button>;
}
```

En Next.js agrega `'use client';` al inicio del archivo.

### Vue

```vue
<script setup lang="ts">
import DeepAlert from 'deep-alert';

async function borrar() {
  const { ok } = await DeepAlert.alert({
    type: 'warning',
    title: '¿Borrar el registro?',
    confirmText: 'Borrar',
    cancelText: 'Cancelar'
  });
  if (ok) DeepAlert.success('Registro borrado');
}
</script>

<template>
  <button @click="borrar">Borrar</button>
</template>
```

### Angular

```ts
import { Component } from '@angular/core';
import DeepAlert from 'deep-alert';

@Component({
  selector: 'app-root',
  template: `<button (click)="borrar()">Borrar</button>`
})
export class App {
  async borrar() {
    const { ok } = await DeepAlert.alert({
      type: 'warning',
      title: '¿Borrar el registro?',
      confirmText: 'Borrar',
      cancelText: 'Cancelar'
    });
    if (ok) DeepAlert.success('Registro borrado');
  }
}
```

### Svelte

```svelte
<script lang="ts">
  import DeepAlert from 'deep-alert';

  async function borrar() {
    const { ok } = await DeepAlert.alert({
      type: 'warning',
      title: '¿Borrar el registro?',
      confirmText: 'Borrar',
      cancelText: 'Cancelar'
    });
    if (ok) DeepAlert.success('Registro borrado');
  }
</script>

<button onclick={borrar}>Borrar</button>
```

## Alertas

```js
const { ok, value, reason } = await DeepAlert.alert({
  type: 'question',            // success, error, warning, info, question, loading
  title: '¿Enviar el pedido?',
  text: 'Son 3 productos',
  look: 'classic',             // classic, solid, cover, glass
  confirmText: 'Enviar',
  cancelText: 'Cancelar'
});
```

`reason` es `confirm`, `deny`, `cancel`, `dismiss` o `timer`.

| Opción | Qué hace |
|---|---|
| `denyText` | Agrega un tercer botón |
| `input`, `validate` | Pide un dato y lo revisa antes de cerrar |
| `onConfirm` | Función async: muestra carga y convierte la ventana en lo que devuelvas. Si lanza un error, lo muestra |
| `hold` | Hay que mantener presionado para confirmar (`true` o milisegundos) |
| `timer` | Se cierra sola tras esos milisegundos |
| `confetti` | Lanza confeti |
| `dismissible: false` | No se cierra con Escape ni tocando afuera |
| `mount` | Dibuja la alerta dentro de un elemento de tu página |

Varios pasos en una sola ventana:

```js
const { ok, values } = await DeepAlert.steps([
  { title: '¿Cómo te llamas?', input: true },
  { title: '¿En qué ciudad vives?', input: true }
]);
```

## Notificaciones

```js
DeepAlert.error('No se pudo guardar');
DeepAlert.toast({ title: 'Archivado', action: { label: 'Deshacer', onClick: restaurar } });
DeepAlert.promise(subir(), { loading: 'Subiendo…', success: 'Listo', error: e => e.message });

const p = DeepAlert.progress('Exportando');
p.set(40);
p.done('Archivo listo');

DeepAlert.island('Audífonos conectados', { type: 'success' });
```

## Confeti y sonidos

```js
DeepAlert.confetti();
DeepAlert.confetti({ count: 200, colors: ['#6fe3c8', '#00a092', '#ffffff'] });
DeepAlert.play('success');
```

Escucha los cuatro sonidos y cambia la animación y la posición en la [demo](https://deep-alert.deepcode.com.mx/#sonidos).

## Configurar

```js
DeepAlert.config({
  sound: 'cristal',       // cristal, marimba, retro, suave, false
  volume: 0.6,
  anim: 'spring',         // spring, drop, flip, jelly, slide
  look: 'classic',
  position: 'top-right',
  duration: 4500,
  lang: 'es',             // es, en
  text: { ok: 'Entendido' }
});
```

```css
.da {
  --da-success: #00a86b;
  --da-error: #d92d4a;
  --da-bg: #fff;
  --da-ink: #1c1620;
  --da-radius: 16px;
  --da-font: 'Tu fuente', sans-serif;
}
```

Mira cómo se ven los colores y estilos en la [demo](https://deep-alert.deepcode.com.mx/#colores).

El modo oscuro sigue el `color-scheme` de tu página. El navegador solo permite sonido después de que la persona toca o hace clic en la página.

## Navegadores

Chrome y Edge 123, Firefox 120 y Safari 17.5, o más nuevos.

## Si vienes de SweetAlert2

| SweetAlert2 | deep-alert |
|---|---|
| `Swal.fire({ icon })` | `DeepAlert.alert({ type })` |
| `confirmButtonText` | `confirmText` |
| `showCancelButton`, `cancelButtonText` | `cancelText` |
| `showDenyButton`, `denyButtonText` | `denyText` |
| `input: 'email'` | `input: { type: 'email' }` |
| `inputValidator` | `validate` |
| `preConfirm` | `onConfirm` |
| `result.isConfirmed` | `result.ok` |
| `toast: true` | `DeepAlert.toast()` |

`html` no existe: todo se inserta como texto, para que un dato de usuario no pueda meter código.

## Desarrollo

```bash
npm install
npx playwright install
npm test
npm run demo
```

## Licencia

MIT. Hecho por el equipo de [DeepCode](https://deepcode.com.mx).
