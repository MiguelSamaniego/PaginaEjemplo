# Web de Elektros: catálogo con cotización

Sitio estático (HTML, CSS y JS, sin base de datos) generado desde un CSV. Es la fase 1: catálogo, fichas indexables, lista de cotización, contacto y SEO local. Más adelante se puede construir un panel de administración con usuarios y base de datos sobre los mismos datos.

## Uso diario

| Para… | Haz esto |
|---|---|
| Agregar o editar productos | Edita `../datos/inventario.csv` (Excel sirve; guarda como CSV UTF-8) |
| Poner fotos | Cópialas a `../imagenes/` (ej. `EL-001-frontal.jpg`) y escribe el nombre en `imagen_local` (varias: `a.jpg\|b.jpg`) |
| Revisar cómo queda | `node build.mjs --preview` y luego `node serve.mjs preview` → http://127.0.0.1:8080 |
| Generar lo que se publica | `node build.mjs` → carpeta `dist/` |
| Cambiar teléfono, WhatsApp, horario, dominio o el año «Desde» | `sitio.config.json` |
| Cambiar una fotografía del diseño | Reemplaza el archivo en `src/img/` con el mismo nombre (ver `src/img/PROMPTS.md`) |

## Reglas que aplica el generador

- Las fotografías de `src/img/` son **ilustrativas, generadas con IA**. Un producto sin foto propia muestra la de su categoría con la etiqueta «Imagen referencial», nunca como si fuera la foto real.

- **Solo se publica** una fila con `aprobado_publicacion = si` **y** `fecha_verificacion` llena. Si falta algo, la consola dice qué fila y por qué.
- Las fotos solo salen en la versión publicada si `permiso_imagen = si`.
- Sin precio se muestra «Consulta precio». Con precio, siempre como «referencial al <fecha> · se confirma al cotizar».
- El stock no se muestra como número: aparece «Disponible», «Agotado por ahora» o «Consulta disponibilidad».
- El SKU no puede repetirse: la segunda fila se ignora y aparece como error.
- Cada build escribe `../caliope/fichas/<SKU>.json`, con lo que falta validar, para que Calíope sepa si un producto está «apto para anuncio».

## La cotización

El cliente arma una lista (o escribe lo que necesita) y la envía:
- **Con `whatsapp` configurado:** un botón abre WhatsApp con el mensaje listo.
- **Sin WhatsApp confirmado (como ahora):** «Copiar mi lista» y botón para llamar.

Si el visitante llegó desde un anuncio con `?utm_campaign=C01`, el mensaje termina con `(Ref: C01)`. Así el vendedor sabe qué video trajo la venta.

## Antes de publicar (lista de control)

- [ ] El dueño aprobó la web y los textos
- [ ] `whatsapp` con el número oficial confirmado
- [ ] `horario` confirmado
- [ ] `url_base` con el dominio definitivo (habilita sitemap.xml y URL canónicas)
- [ ] Al menos 20 productos con `aprobado_publicacion = si`, fotos propias y `permiso_imagen = si`
- [ ] Logo oficial en `src/` y su ruta en `logo` dentro de `sitio.config.json` (opcional; si no, se usa el texto ELEKTROS)
- [ ] `ga4_id` si se usará Google Analytics (el sitio pide consentimiento antes de cargarlo)

## Publicar

`dist/` es una carpeta de archivos estáticos: sirve en cualquier hosting.
- **Servidor propio (nginx):** copia `dist/` a la raíz del sitio y configura `error_page 404 /404.html;`.
- **En una subcarpeta** (por ejemplo, GitHub Pages de un repositorio): `RUTA_BASE=/nombre-repo/ node build.mjs`. El flujo `.github/workflows/pages.yml` publica la vista previa así, solo cuando se ejecuta a mano.
- **Netlify o Cloudflare Pages (gratis):** arrastra la carpeta `dist/` o conecta el repositorio con el comando `node build.mjs` y la salida `dist`.

Para volver atrás, basta con reemplazar `dist/` por la copia anterior.

## Archivos

```
build.mjs           generador (Node 18+, sin dependencias)
serve.mjs           servidor local de revisión (solo 127.0.0.1)
sitio.config.json   datos del negocio
src/                estilos, JS, favicon y fuentes Barlow (licencia OFL)
src/img/            fotografías ilustrativas (IA), imagen para compartir og.jpg y PROMPTS.md
preview/            salida de vista previa (noindex; no va al repositorio)
dist/               salida para publicar (no va al repositorio)
```
