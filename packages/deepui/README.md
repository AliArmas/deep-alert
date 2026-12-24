# DeepUI

Framework de interfaz de [DeepCode](https://deepcode.com.mx) que se usa con clases. Primera parte: botones.

- `deepui.css`: base, colores, tamaños, formas y efectos.
- `deepui.js`: comportamiento de los efectos con estado. Se activa solo.
- `index.html`: página de demostración (usa `docs/deep-alert.js` de este repositorio para los sonidos).

```html
<link rel="stylesheet" href="deepui.css">
<script src="deepui.js" defer></script>

<button class="dui-btn dui-mint dui-lg dui-pill dui-push">Empezar</button>
```

| Grupo | Clases |
|---|---|
| Color | `dui-wine` `dui-crimson` `dui-coral` `dui-sun` `dui-mint` `dui-sky` `dui-pink` `dui-green` |
| Tamaño | `dui-sm` `dui-lg` |
| Forma | `dui-square` `dui-pill` |
| Efecto | `dui-push` `dui-jelly` `dui-ink` `dui-magnet` `dui-arrow` `dui-shine` `dui-load` `dui-hold` `dui-twice` `dui-copy` `dui-like` `dui-download` |

Usa un solo efecto por botón.
