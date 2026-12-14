# Fotografías ilustrativas (generadas con IA)

Generadas el 10 de diciembre de 2026 con **Grok Imagine**, desde la CLI de Grok Build (herramienta `image_gen`). Después se recortaron y se pasaron a WebP: 1280 px de ancho las panorámicas y 720 px las de categoría.

**Reglas que siguen:**
- No muestran la tienda real, el logo, marcas comerciales ni texto.
- No son fotos de productos concretos: la web las rotula como ilustrativas o «Imagen referencial».
- Las personas aparecen con equipo de protección y haciendo un trabajo seguro.

Para reemplazar una imagen basta con dejar otra con el mismo nombre. Las de categoría se llaman `cat-<categoría sin tildes>.webp` (por ejemplo, `cat-plomeria.webp`). El generador las usa solas si existen.

Todos los prompts terminan con el mismo estilo:

> Professional commercial photography, photorealistic, natural soft light, shallow depth of field, clean editorial composition, warm tones with subtle red and yellow accents, high detail. Absolutely no text, letters, numbers, logos, labels, signage or brand names anywhere in the image.

| Archivo | Dónde se usa | Proporción | Prompt |
|---|---|---|---|
| `hero.webp`, `hero-800.webp`, `og.jpg` | Portada, página de contacto e imagen para compartir | 16:9 | Top-down flat lay on a dark charcoal workbench: coils of red, black and yellow electrical wire, a cordless drill, pliers, wire stripper, tape measure, a modular circuit breaker, a white wall switch, screws and wall plugs neatly arranged on the right half, empty dark negative space on the left half. |
| `catalogo.webp` | Cabecera del catálogo y página 404 | 16:9 | Wide interior view of a modern, well organized hardware and electrical supply store aisle: tidy shelves with spools of colored electrical cable, boxed circuit breakers, wall switches, conduit pipes, power tools and hand tools, warm overhead lighting, the aisle leading into depth, no people. |
| `pro.webp`, `pro-800.webp` | Sección «Para profesionales» | 16:9 | A Latin American electrician wearing a white hard hat, safety glasses and insulated gloves, carefully working on an open residential electrical panel with tidy wiring, safe professional practice, side view, focused. |
| `historia.webp` | Sección «Desde 1999» (recorte 4:3) | 16:9 | A Latin American construction foreman in a hard hat and a plain navy blue work t-shirt reviewing a materials checklist on a clipboard at a residential building site with brick walls in progress, Andean mountains softly blurred in the background, golden hour. **Pendiente (pedido del dueño, 10-dic-2026): camiseta azul marino con el logo de Elektros en el pecho. El logo debe añadirse con la imagen oficial de la empresa, no generarse con IA.** |
| `cotizar.webp` | «Cotiza en 3 pasos» y página de cotización (recorte 4:3) | 16:9 | Hardware store counter seen from the customer side: a paper shopping list with abstract illegible pencil marks, a pencil, a tape measure, a few electrical parts and screws on the wooden counter, softly blurred shelves full of materials in the background. |
| `cat-escaleras.webp` | Categoría Escaleras | 1:1 | A tall fiberglass extension ladder and a fiberglass step ladder with yellow rails standing against a clean light grey wall in a bright warehouse, full view of both ladders, nobody on them. |
| `cat-electricidad.webp` | Categoría Electricidad | 1:1 | Electrical installation materials on a wooden workbench: spools of copper electrical cable with red, black and yellow insulation, modular circuit breakers, white wall switches and outlets, a roll of electrical tape and a junction box. |
| `cat-herramientas.webp` | Categoría Herramientas | 1:1 | Power tools and hand tools arranged on a dark workshop table: cordless drill, angle grinder, hammer, adjustable wrench, screwdrivers, pliers and a tape measure. |
| `cat-construccion.webp` | Categoría Construcción | 1:1 | Construction materials at a building site: stacked red clay bricks, a bucket of fresh mortar with a steel trowel, a spirit level, plain unprinted cement bags and steel rebar, soft morning light. |
| `cat-pintura.webp` | Categoría Pintura | 1:1 | Painting supplies: open cans of paint in warm colors, paint rollers, a roller tray, brushes of different sizes and masking tape on a drop cloth, a freshly painted wall in the background. |
| `cat-hogar.webp` | Categoría Hogar | 1:1 | Home hardware essentials neatly organized on a light wooden shelf: LED light bulbs, door handles and locks, hinges, an extension cord and wall hooks. |
| `cat-plomeria.webp` | Categoría Plomería | 1:1 | Plumbing materials: white and grey PVC pipes, elbow and tee fittings, a chrome kitchen faucet, flexible hoses, thread seal tape and a pipe wrench on a clean light surface. |
| `cat-acabados.webp` | Categoría Acabados | 1:1 | Floor and wall finishing materials: stacked ceramic and porcelain tile samples in neutral tones, tile spacers, a notched trowel and a grout float, a partially tiled floor in a bright room. |

`og.jpg` (1200 × 630) es la imagen para compartir en redes. Se armó con `hero` y el texto en Barlow Condensed. `mapa-fondo.svg` es un dibujo propio, no un mapa real: solo hace de fondo mientras no se carga Google Maps.
