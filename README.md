# Rizhonix · App web del sistema

Versión actualizada con diseño oscuro, sin imagen del prototipo dentro del panel y con módulo de **fertirrigación** integrado.

## Funcionamiento representado

- El condensador es la única fuente de agua.
- El depósito almacena hasta 20 L.
- Producción indicada: aproximadamente 20 L cada 12 horas.
- Al llegar a 20 L, captación y conversor se detienen automáticamente.
- Cuando se utiliza agua para riego, el condensador inicia un nuevo ciclo.
- La fertirrigación solo se activa junto con el riego por goteo.
- El conversor alimenta el frigobar modificado usado como condensador.
- Panel solar y dos baterías de 12 V forman el sistema energético.

## Subir a GitHub Pages

Sube estos archivos a la raíz de tu repositorio y acepta reemplazar los anteriores:

- `index.html`
- `styles.css`
- `app.js`
- `logo-rizhonix.png`
- `.nojekyll`
- `README.md`

Después espera uno o dos minutos y actualiza la página publicada con `Ctrl + F5`.

## Uso durante la presentación

La app inicia en **Modo exposición activo**, por lo que el llenado del tanque avanza de manera acelerada para que sea visible. Este botón se puede desactivar desde el panel general.

La velocidad acelerada solo afecta la visualización del ciclo; los valores declarados del sistema siguen siendo: **20 L por ciclo en aproximadamente 12 horas**.
