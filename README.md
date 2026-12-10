# Elektros · catálogo web con cotización

Sitio web de **Elektros Ferrisariato Matriz** (Loja, Ecuador): material eléctrico, herramientas y ferretería, junto a la Puerta de la Ciudad.

El sitio es estático (HTML, CSS y JS, sin base de datos ni dependencias) y se genera desde una hoja de inventario en CSV. Tiene portada, catálogo con buscador y filtros, ficha por producto, lista de cotización que se envía por WhatsApp o se copia, contacto con mapa y políticas.

> **Estado: vista previa.** Los productos todavía no están validados por el dueño, y el horario y el WhatsApp oficial están por confirmar. La versión para publicar (`node build.mjs`) solo muestra lo aprobado.

## Probarlo en tu computadora

Necesitas Node.js 18 o superior.

```bash
cd web
node build.mjs --preview      # genera web/preview/ con todo y avisos de lo que falta
node serve.mjs preview        # http://127.0.0.1:8080
```

Para generar la versión que se publica: `node build.mjs`. La salida queda en `web/dist/`.

## Estructura

```
web/
  build.mjs            generador del sitio
  serve.mjs            servidor local de revisión (solo 127.0.0.1)
  sitio.config.json    datos del negocio: dirección, teléfono, WhatsApp, horario, dominio
  src/                 estilos, JavaScript, fuentes Barlow (OFL) e imágenes del diseño
  src/img/PROMPTS.md   cómo se generaron las fotografías ilustrativas (IA)
datos/
  inventario.csv       productos: lo que se edita a diario (Excel → CSV UTF-8)
  plantilla_inventario.csv
  categorias_por_validar.csv
imagenes/              fotos reales de los productos (SKU-frontal.jpg, …)
.github/workflows/     publicación manual de la vista previa en GitHub Pages
```

El uso diario, las reglas de publicación y la lista de control antes de salir en línea están en [web/README.md](web/README.md).

## Ver la vista previa en GitHub Pages

1. **Settings → Pages → Build and deployment → Source:** elige «GitHub Actions».
2. **Actions → «Publicar vista previa en GitHub Pages» → Run workflow.**
3. El sitio queda en `https://<usuario>.github.io/<repositorio>/`. Como es la vista previa, lleva el aviso «VISTA PREVIA» y `noindex`, así que Google no la indexa.

## Imágenes

Las fotografías de portada, categorías y secciones son **ilustrativas y están generadas con IA**; el pie de página y la política del sitio lo dicen. Si un producto aún no tiene foto propia, se muestra la imagen de su categoría con la etiqueta «Imagen referencial». Las fotos reales van en `imagenes/` y solo se publican con `permiso_imagen = si`.
