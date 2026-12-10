#!/usr/bin/env node
/**
 * Generador del sitio de Elektros (sin dependencias, Node 18+).
 *
 *   node build.mjs            → dist/      versión para PUBLICAR: solo productos aprobados y verificados
 *   node build.mjs --preview  → preview/   VISTA PREVIA interna: todo, con avisos de lo que falta (noindex)
 *
 * Datos:   ../datos/inventario.csv          (columnas de ../datos/plantilla_inventario.csv)
 *          ../datos/categorias_por_validar.csv
 *          sitio.config.json                (dirección, teléfono, WhatsApp, horario, dominio…)
 * Fotos:   ../imagenes/<archivo>            (columna imagen_local; varias separadas por |)
 * Diseño:  src/ (estilos, JS, fuentes) y src/img/ (fotografías ilustrativas generadas con IA, ver src/img/PROMPTS.md)
 * Salida extra: ../caliope/fichas/<SKU>.json (ficha por SKU para Calíope, con lo que falta validar)
 *
 * Variables de entorno opcionales (útiles en GitHub Pages u otro hosting):
 *   RUTA_BASE=/PaginaEjemplo/   reemplaza "ruta_base" de sitio.config.json
 *   URL_BASE=https://…          reemplaza "url_base"
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..");
const PREVIEW = process.argv.includes("--preview");
const SALIDA = path.join(AQUI, PREVIEW ? "preview" : "dist");
const HOY = new Date().toISOString().slice(0, 10);
const ANIO = new Date().getFullYear();

const cfg = JSON.parse(fs.readFileSync(path.join(AQUI, "sitio.config.json"), "utf8"));
const BASE = (process.env.RUTA_BASE || cfg.ruta_base || "/").replace(/\/?$/, "/");
const URL_BASE = (process.env.URL_BASE ?? cfg.url_base ?? "").replace(/\/$/, "");
const avisos = [], errores = [];

/* ───────────── utilidades ───────────── */
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const slug = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
const si = (v) => ["si", "sí", "s", "true", "1", "x", "yes"].includes(String(v || "").trim().toLowerCase());
const u = (p = "") => BASE + p.replace(/^\//, "");
const abs = (p = "") => (URL_BASE ? URL_BASE + u(p) : "");
const fmtPrecio = (n) => new Intl.NumberFormat("es-EC", { style: "currency", currency: "USD" }).format(n);
const fmtFecha = (f) => (/^\d{4}-\d{2}-\d{2}$/.test(f) ? f.split("-").reverse().join("/") : f);
const hash = (f) => crypto.createHash("sha1").update(fs.readFileSync(f)).digest("hex").slice(0, 8);

function leerCSV(archivo) {
  if (!fs.existsSync(archivo)) return [];
  const txt = fs.readFileSync(archivo, "utf8").replace(/^\uFEFF/, "");
  const filas = [];
  let fila = [], campo = "", comillas = false;
  for (let i = 0; i < txt.length; i++) {
    const c = txt[i];
    if (comillas) {
      if (c === '"' && txt[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && txt[i + 1] === "\n") i++;
      fila.push(campo); campo = "";
      if (fila.some((x) => x.trim() !== "")) filas.push(fila);
      fila = [];
    } else campo += c;
  }
  if (campo !== "" || fila.length) { fila.push(campo); if (fila.some((x) => x.trim() !== "")) filas.push(fila); }
  const [cab, ...resto] = filas;
  return resto.map((f, n) => Object.fromEntries(cab.map((k, i) => [k.trim(), (f[i] ?? "").trim()]).concat([["_fila", n + 2]])));
}

/* ───────────── iconos (trazos propios, 24×24) ───────────── */
const ICONOS = {
  escaleras: '<path d="M7 3v18M17 3v18M7 7h10M7 11h10M7 15h10M7 19h10"/>',
  electricidad: '<path d="M13 2 4 14h7l-1 8 9-12h-7l1-8z"/>',
  herramientas: '<path d="M4 20l9-9"/><path d="M11 7l3-3 6 6-3 3z"/><path d="M14 4l2-2"/>',
  construccion: '<rect x="3" y="5" width="18" height="14" rx="1"/><path d="M3 10h18M3 15h18M9 5v5M15 10v5M9 15v4"/>',
  pintura: '<rect x="3" y="3" width="14" height="6" rx="1.5"/><path d="M17 6h3v5h-8v3"/><rect x="10" y="14" width="4" height="7" rx="1"/>',
  hogar: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  plomeria: '<path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z"/>',
  acabados: '<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>',
  caja: '<path d="M3 7l9-4 9 4-9 4-9-4z"/><path d="M3 7v10l9 4 9-4V7"/><path d="M12 11v10"/>',
  lista: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/>',
  telefono: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
  pin: '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
  ruta: '<path d="M3 11l18-8-8 18-2-8z"/>',
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  reloj: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  medalla: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/>',
};
const icono = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[k] || ICONOS.caja}</svg>`;
const iconoCat = (cat) => icono(ICONOS[slug(cat)] ? slug(cat) : "caja");
/* Marca: la misma «E» del favicon. Si el dueño entrega su logo oficial, se usa "logo" en sitio.config.json. */
const SIMBOLO = '<svg viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="12" fill="#a51920"/><path d="M20 13h25v8H29v7h13v8H29v7h16v8H20z" fill="#ffd23f"/></svg>';
const marca = (sub = "Ferrisariato · " + cfg.ciudad) => cfg.logo
  ? `<img src="${u(cfg.logo)}" alt="${esc(cfg.nombre)}">`
  : `${SIMBOLO}<span><b>${esc(cfg.nombre.toUpperCase())}</b><small>${esc(sub)}</small></span>`;

/* ───────────── imágenes del diseño (src/img) ───────────── */
const DIR_DISENO = path.join(AQUI, "src", "img");
const hayImg = (f) => fs.existsSync(path.join(DIR_DISENO, f));
const img = (f) => u(`assets/img/${f}`);
const imgCat = (catSlug) => (hayImg(`cat-${catSlug}.webp`) ? img(`cat-${catSlug}.webp`) : "");

/* ───────────── datos ───────────── */
const filas = leerCSV(path.join(RAIZ, "datos", "inventario.csv"));
const catsValidar = leerCSV(path.join(RAIZ, "datos", "categorias_por_validar.csv"));
const DIR_IMG = path.join(RAIZ, "imagenes");
const vistos = new Set();
const todos = [];

for (const f of filas) {
  const ref = `fila ${f._fila} (${f.sku || "sin SKU"})`;
  if (!f.sku) { errores.push(`${ref}: falta el SKU; se omite.`); continue; }
  if (vistos.has(f.sku)) { errores.push(`${ref}: SKU duplicado; se omite esta fila.`); continue; }
  vistos.add(f.sku);
  if (!f.nombre || !f.categoria) { errores.push(`${ref}: falta nombre o categoría; se omite.`); continue; }

  const p = {
    sku: f.sku, nombre: f.nombre, marca: f.marca, modelo: f.modelo, categoria: f.categoria, catSlug: slug(f.categoria),
    descripcion: f.descripcion, garantia: f.garantia, fuente: f.fuente,
    caracteristicas: (f.caracteristicas || "").split("|").map((s) => s.trim()).filter(Boolean),
    destacado: si(f.destacado), permisoImagen: si(f.permiso_imagen), fecha: f.fecha_verificacion,
    aprobado: si(f.aprobado_publicacion), precio: null, stock: null, imagenes: [], faltantes: [],
  };
  p.slug = `${slug(p.nombre)}-${slug(p.sku)}`;
  p.url = u(`productos/${p.slug}/`);

  if (f.precio_usd) {
    const n = Number(f.precio_usd.replace(/[$\s]/g, "").replace(",", "."));
    if (Number.isFinite(n) && n > 0) p.precio = n;
    else errores.push(`${ref}: precio_usd «${f.precio_usd}» no es un número; no se muestra precio.`);
  }
  if (f.stock !== "") {
    const s = Number(f.stock);
    if (Number.isInteger(s) && s >= 0) p.stock = s;
    else if (f.stock) avisos.push(`${ref}: stock «${f.stock}» no es un entero; se muestra «Consulta disponibilidad».`);
  }
  for (const archivo of (f.imagen_local || "").split("|").map((s) => s.trim()).filter(Boolean)) {
    if (!fs.existsSync(path.join(DIR_IMG, archivo))) { avisos.push(`${ref}: no existe imagenes/${archivo}.`); continue; }
    if (!/\.(jpe?g|png|webp)$/i.test(archivo)) { avisos.push(`${ref}: ${archivo} no es JPG, PNG ni WEBP.`); continue; }
    p.imagenes.push(archivo);
  }
  if (!p.marca) p.faltantes.push("marca");
  if (!p.modelo) p.faltantes.push("modelo");
  if (!p.descripcion) p.faltantes.push("descripción");
  if (p.precio == null) p.faltantes.push("precio actual");
  if (p.stock == null) p.faltantes.push("stock");
  if (!p.imagenes.length) p.faltantes.push("fotos");
  else if (!p.permisoImagen) p.faltantes.push("permiso de las fotos");
  if (!p.fecha) p.faltantes.push("fecha de verificación");
  if (!p.aprobado) p.faltantes.push("aprobación del dueño");

  if (p.aprobado && !p.fecha) { errores.push(`${ref}: aprobado pero sin fecha_verificacion; no se publica.`); p.aprobado = false; }
  if (p.aprobado && p.imagenes.length && !p.permisoImagen) avisos.push(`${ref}: fotos sin permiso; se publica sin fotos.`);
  todos.push(p);
}

const productos = PREVIEW ? todos : todos.filter((p) => p.aprobado);
for (const p of productos) p.fotos = PREVIEW || p.permisoImagen ? p.imagenes : [];
const pendiente = (p) => !p.aprobado;

const categorias = (() => {
  const m = new Map();
  for (const p of productos) {
    const c = m.get(p.catSlug) || { nombre: p.categoria, slug: p.catSlug, n: 0, estado: "" };
    c.n++; m.set(p.catSlug, c);
  }
  if (PREVIEW) for (const c of catsValidar) {
    const s = slug(c.categoria);
    if (!m.has(s)) m.set(s, { nombre: c.categoria, slug: s, n: 0, estado: c.estado });
    else m.get(s).estado = c.estado;
  }
  return [...m.values()];
})();
const marcas = [...new Set(productos.map((p) => p.marca).filter(Boolean))].sort();

/* ───────────── piezas comunes ───────────── */
const WA = cfg.whatsapp ? String(cfg.whatsapp).replace(/\D/g, "") : "";
const TEL = cfg.telefono || "";
const telVisible = cfg.telefono_visible || TEL;
const horario = Array.isArray(cfg.horario) ? cfg.horario.filter((h) => h.dias && h.horas) : [];
const DESDE = /^\d{4}$/.test(String(cfg.desde || "")) ? Number(cfg.desde) : null;
const ANIOS = DESDE ? Math.floor((ANIO - DESDE) / 5) * 5 : 0;           // «más de 25 años»
const giro = Array.isArray(cfg.giro) ? cfg.giro.filter(Boolean) : [];
const mapaEmbed = `https://www.google.com/maps?q=${encodeURIComponent(cfg.mapa_consulta)}&output=embed`;
const comoLlegar = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(cfg.mapa_consulta)}`;
const V = { css: hash(path.join(AQUI, "src", "styles.css")), js: hash(path.join(AQUI, "src", "app.js")) };
const OG = hayImg("og.jpg") ? "assets/img/og.jpg" : "";
const chipPreview = (txt) => (PREVIEW ? `<span class="chip chip-alerta">${esc(txt)}</span>` : "");

const negocioLD = () => ({
  "@context": "https://schema.org",
  "@type": "HardwareStore",
  name: cfg.nombre_completo || cfg.nombre,
  ...(URL_BASE && { url: abs(""), ...(OG && { image: abs(OG) }) }),
  ...(TEL && { telephone: TEL }),
  ...(DESDE && { foundingDate: String(DESDE) }),
  address: { "@type": "PostalAddress", streetAddress: cfg.direccion, addressLocality: cfg.ciudad, addressRegion: cfg.provincia, addressCountry: cfg.pais },
  ...(horario.some((h) => h.schema) && { openingHours: horario.map((h) => h.schema).filter(Boolean) }),
  ...([cfg.facebook, cfg.instagram, cfg.tiktok].some(Boolean) && { sameAs: [cfg.facebook, cfg.instagram, cfg.tiktok].filter(Boolean) }),
});

function layout({ titulo, descripcion, ruta, cuerpo, ld = [], activo = null, og = "website", precarga = "" }) {
  const tituloCompleto = ruta === "" ? `${cfg.nombre} Loja | ${cfg.eslogan}` : `${titulo} | ${cfg.nombre} Loja`;
  const nav = [["", "Inicio"], ["catalogo/", "Catálogo"], ["contacto/", "Contacto"]]
    .map(([r, t]) => `<a href="${u(r)}"${activo === r ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  return `<!doctype html>
<html lang="es-EC">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(tituloCompleto)}</title>
<meta name="description" content="${esc(descripcion)}">
${PREVIEW ? '<meta name="robots" content="noindex,nofollow">' : ""}
${URL_BASE ? `<link rel="canonical" href="${abs(ruta)}">` : ""}
<meta property="og:type" content="${og}">
<meta property="og:locale" content="es_EC">
<meta property="og:site_name" content="${esc(cfg.nombre_completo)}">
<meta property="og:title" content="${esc(tituloCompleto)}">
<meta property="og:description" content="${esc(descripcion)}">
${URL_BASE ? `<meta property="og:url" content="${abs(ruta)}">${OG ? `<meta property="og:image" content="${abs(OG)}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">` : ""}` : ""}
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#a51920">
<link rel="icon" href="${u("assets/favicon.svg")}" type="image/svg+xml">
<link rel="preload" href="${u("assets/fonts/BarlowCondensed-ExtraBold.woff2")}" as="font" type="font/woff2" crossorigin>
${precarga}
<link rel="stylesheet" href="${u("assets/styles.css")}?v=${V.css}">
${ld.map((x) => `<script type="application/ld+json">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body data-whatsapp="${esc(WA)}" data-tel="${esc(TEL)}" data-tel-visible="${esc(telVisible)}" data-negocio="${esc(cfg.nombre)}" data-base="${esc(BASE)}" data-ga4="${esc(cfg.ga4_id || "")}">
<a class="saltar" href="#contenido">Saltar al contenido</a>
${PREVIEW ? '<div class="aviso-preview"><p>VISTA PREVIA INTERNA · NO PUBLICAR · Los productos marcados como pendientes aún no están validados por el dueño</p></div>' : ""}
<div class="topbar"><div class="wrap">
  <span><b>Matriz ${esc(cfg.ciudad)}</b><span class="solo-escritorio"> · ${esc(cfg.direccion)} · ${esc(cfg.referencia)}</span></span>
  ${TEL ? `<a href="tel:${esc(TEL)}">Llámanos: ${esc(telVisible)}</a>` : ""}
</div></div>
<header class="cabecera"><div class="wrap">
  <a class="marca" href="${u()}" aria-label="${esc(cfg.nombre)}, inicio">${marca()}</a>
  <button class="menu-btn" type="button" aria-expanded="false" aria-controls="nav">Menú</button>
  <nav id="nav" class="nav" aria-label="Principal">${nav}<a class="btn-cot" href="${u("cotizacion/")}"${activo === "cotizacion/" ? ' aria-current="page"' : ""}>${icono("lista")}Cotización<span class="contador" data-contador data-vacio>0</span></a></nav>
</div></header>
<main id="contenido">
${cuerpo}
</main>
<footer class="pie">
  ${activo === "cotizacion/" ? "" : `<div class="pie-cta"><div class="wrap">
    <div><b>¿Tienes tu lista de materiales?</b><span>Envíanosla y te confirmamos precio y disponibilidad.</span></div>
    <a class="btn btn-amarillo" href="${u("cotizacion/")}">${icono("lista")}Armar mi cotización</a>
  </div></div>`}
  <div class="wrap pie-cols">
    <div>
      <a class="marca" href="${u()}" aria-label="${esc(cfg.nombre)}, inicio">${marca()}</a>
      <p>${esc(cfg.eslogan)} en el centro de ${esc(cfg.ciudad)}${DESDE ? ` desde ${DESDE}` : ""}.<br>${esc(cfg.direccion)} · ${esc(cfg.referencia)}</p>
      ${TEL ? `<p><a href="tel:${esc(TEL)}">${icono("telefono").replace("<svg", '<svg width="16" height="16" style="vertical-align:-3px;margin-right:6px"')}${esc(telVisible)}</a></p>` : ""}
    </div>
    <div>
      <h3>Navegación</h3>
      <ul><li><a href="${u("catalogo/")}">Catálogo</a></li><li><a href="${u("cotizacion/")}">Mi cotización</a></li><li><a href="${u("contacto/")}">Contacto y ubicación</a></li><li><a href="${u("politicas/")}">Privacidad y condiciones</a></li></ul>
    </div>
    <div>
      <h3>Horario</h3>
      ${horario.length ? `<ul>${horario.map((h) => `<li>${esc(h.dias)}: ${esc(h.horas)}</li>`).join("")}</ul>` : PREVIEW ? '<p><span class="chip chip-alerta">Horario por confirmar</span></p>' : "<p>Llámanos para confirmar el horario de atención.</p>"}
      ${[["facebook", "Facebook"], ["instagram", "Instagram"], ["tiktok", "TikTok"]].filter(([k]) => cfg[k]).map(([k, t]) => `<a href="${esc(cfg[k])}" rel="noopener">${t}</a>`).join(" · ")}
    </div>
  </div>
  <div class="pie-legal"><div class="wrap"><span>© ${ANIO} ${esc(cfg.nombre_completo)}</span><span>Precios y disponibilidad se confirman al cotizar. Fotografías ilustrativas generadas con IA.</span></div></div>
</footer>
<nav class="barra-movil" aria-label="Acciones rápidas">
  ${TEL ? `<a class="btn btn-borde-osc" href="tel:${esc(TEL)}">${icono("telefono")}Llamar</a>` : ""}
  ${WA ? `<a class="btn btn-verde" href="https://wa.me/${WA}" rel="noopener">${icono("chat")}WhatsApp</a>` : ""}
  <a class="btn btn-rojo" href="${u("cotizacion/")}">${icono("lista")}Cotizar <span class="contador" data-contador data-vacio>0</span></a>
</nav>
${cfg.ga4_id ? `<div id="consent" class="consent" role="dialog" aria-label="Analítica"><p>Usamos analítica anónima para saber qué productos interesan más. No recogemos tu nombre ni teléfono. ¿Aceptas?</p><div class="acciones"><button class="btn btn-rojo" data-si type="button">Aceptar</button><button class="btn btn-borde-osc" data-no type="button">No, gracias</button></div></div>` : ""}
<script src="${u("assets/app.js")}?v=${V.js}" defer></script>
</body>
</html>
`;
}

/* Cabecera oscura de las páginas interiores, con migas de pan */
function cabezaPagina({ titulo, texto = "", migas = [], fondo = "" }) {
  return `<section class="cabeza-pagina">${fondo && hayImg(fondo) ? `<img src="${img(fondo)}" alt="" decoding="async">` : ""}<div class="wrap">
  <nav class="migas" aria-label="Ruta"><ol><li><a href="${u()}">Inicio</a></li>${migas.map(([r, t]) => (r ? `<li><a href="${u(r)}">${esc(t)}</a></li>` : `<li aria-current="page">${esc(t)}</li>`)).join("")}</ol></nav>
  <h1>${esc(titulo)}</h1>${texto ? `<p>${texto}</p>` : ""}
</div></section>`;
}

/* Sin foto real: imagen ilustrativa de la categoría, siempre rotulada como referencial */
function foto(p, clase = "") {
  if (p.fotos.length) return `<img src="${u(`img/productos/${encodeURIComponent(p.fotos[0])}`)}" alt="${esc(p.nombre)}" loading="lazy" decoding="async"${clase}>`;
  const ref = imgCat(p.catSlug);
  if (ref) return `<img class="referencial" src="${ref}" alt="" loading="lazy" decoding="async"><span class="chip chip-oscuro">Imagen referencial</span>`;
  return `<div class="sin-foto">${iconoCat(p.categoria)}<span>${PREVIEW ? "Foto real pendiente" : "Foto próximamente"}</span></div>`;
}
function bloquePrecio(p) {
  if (p.precio != null) return `<div class="prod-precio">${fmtPrecio(p.precio)}<small>Precio referencial${p.fecha ? ` al ${fmtFecha(p.fecha)}` : ""} · se confirma al cotizar</small></div>`;
  return `<div class="prod-consulta">Consulta precio</div>`;
}
function tarjeta(p) {
  const texto = slug([p.nombre, p.marca, p.modelo, p.categoria, p.sku].join(" ")).replace(/-/g, " ");
  return `<article class="prod" data-producto data-categoria="${esc(p.catSlug)}" data-marca="${esc(p.marca)}" data-texto="${esc(texto)}">
  <a class="prod-foto" href="${p.url}" tabindex="-1" aria-hidden="true">${foto(p)}${PREVIEW && pendiente(p) ? '<span class="chip chip-alerta">Pendiente de validación</span>' : ""}</a>
  <div class="prod-cuerpo">
    <span class="prod-cat">${esc(p.categoria)}</span>
    <h3><a href="${p.url}">${esc(p.nombre)}</a></h3>
    ${p.marca || p.modelo ? `<p class="prod-meta">${esc([p.marca, p.modelo].filter(Boolean).join(" · "))}</p>` : ""}
    ${bloquePrecio(p)}
    <div class="prod-acciones">
      <a class="btn btn-borde-osc" href="${p.url}">Ver ficha</a>
      <button class="btn btn-rojo" type="button" data-agregar data-sku="${esc(p.sku)}" data-nombre="${esc(p.nombre)}" data-url="${p.url}">+ Cotizar</button>
    </div>
  </div>
</article>`;
}
function tarjetaCategoria(c) {
  const foto = imgCat(c.slug);
  const estado = PREVIEW && c.estado ? `<span class="chip ${c.n ? "chip-ok" : "chip-alerta"}">${esc(c.estado)}</span>` : "";
  return `<a class="cat${foto ? "" : " cat-sin-foto"}" href="${u(`catalogo/?cat=${c.slug}`)}">${foto ? `<img src="${foto}" alt="" loading="lazy" decoding="async">` : iconoCat(c.nombre)}${estado}
  <b>${esc(c.nombre)}</b>
  <span class="cat-pie"><small>${c.n ? `${c.n} producto${c.n > 1 ? "s" : ""} en línea` : "Consulta en tienda"}</small>${icono("flecha")}</span>
</a>`;
}
function bloqueUbicacion(titulo = "Visítanos") {
  return `<div class="seccion-cabeza"><div><span class="kicker">Ubicación</span><h2>${titulo}</h2><p>${esc(cfg.referencia)}, en el centro de ${esc(cfg.ciudad)}.</p></div></div>
<div class="ubica">
  <div class="ubica-datos">
    <dl>
      <div>${icono("pin")}<div><dt>Dirección</dt><dd>${esc(cfg.direccion)}<small>${esc(cfg.ciudad)} · ${esc(cfg.referencia)}</small></dd></div></div>
      ${TEL ? `<div>${icono("telefono")}<div><dt>Teléfono</dt><dd><a href="tel:${esc(TEL)}">${esc(telVisible)}</a>${PREVIEW && !cfg.telefono_confirmado ? '<small><span class="chip chip-alerta">Publicado en directorios · confirmar</span></small>' : ""}</dd></div></div>` : ""}
      ${WA ? `<div>${icono("chat")}<div><dt>WhatsApp</dt><dd><a href="https://wa.me/${WA}" rel="noopener">Escríbenos</a></dd></div></div>` : ""}
      <div>${icono("reloj")}<div><dt>Horario</dt><dd>${horario.length ? horario.map((h) => `${esc(h.dias)}: ${esc(h.horas)}`).join("<br>") : PREVIEW ? '<span class="chip chip-alerta">Por confirmar con el dueño</span>' : "Llámanos para confirmar"}</dd></div></div>
    </dl>
    <div class="acciones">
      <a class="btn btn-rojo" href="${comoLlegar}" rel="noopener" target="_blank">${icono("ruta")}Cómo llegar</a>
      ${TEL ? `<a class="btn btn-borde-osc" href="tel:${esc(TEL)}">${icono("telefono")}Llamar</a>` : ""}
    </div>
  </div>
  <div class="mapa"><div class="mapa-cargar"><div><p>El mapa se carga desde Google Maps.</p><button class="btn btn-borde-osc" type="button" data-mapa="${esc(mapaEmbed)}">${icono("pin")}Ver mapa</button></div></div></div>
</div>`;
}

/* ───────────── páginas ───────────── */
const paginas = {};
const destacados = (() => { const d = productos.filter((p) => p.destacado); return (d.length ? d : productos).slice(0, 8); })();
const heroSrcset = hayImg("hero-800.webp") ? `${img("hero-800.webp")} 800w, ${img("hero.webp")} 1280w` : "";

paginas["index.html"] = layout({
  titulo: "Inicio", ruta: "", activo: "",
  descripcion: `${cfg.nombre_completo}: ${cfg.eslogan.toLowerCase()} en ${cfg.ciudad}. ${cfg.direccion}, ${cfg.referencia.toLowerCase()}. Arma tu lista y cotiza.`,
  ld: [negocioLD()],
  precarga: hayImg("hero.webp") ? `<link rel="preload" as="image" href="${img("hero.webp")}"${heroSrcset ? ` imagesrcset="${heroSrcset}" imagesizes="100vw"` : ""} fetchpriority="high">` : "",
  cuerpo: `
<section class="hero">
  ${hayImg("hero.webp") ? `<div class="hero-fondo"><img src="${img("hero.webp")}"${heroSrcset ? ` srcset="${heroSrcset}" sizes="100vw"` : ""} alt="" fetchpriority="high" decoding="async"></div>` : ""}
  <div class="wrap"><div class="hero-texto">
    <span class="kicker">Matriz ${esc(cfg.ciudad)} · ${esc(cfg.referencia)}</span>
    <h1>Material eléctrico y ferretería <em>para tu obra</em></h1>
    <p class="lead">Arma tu lista, envíanosla y te confirmamos precio y disponibilidad. Atención en el centro de ${esc(cfg.ciudad)}.</p>
    <div class="acciones">
      <a class="btn btn-amarillo" href="${u("catalogo/")}">Ver catálogo${icono("flecha")}</a>
      <a class="btn btn-borde" href="${u("cotizacion/")}">Pedir cotización</a>
    </div>
    <div class="hero-datos">
      <span>${icono("pin")}${esc(cfg.direccion)}</span>
      ${TEL ? `<span>${icono("telefono")}${esc(telVisible)}</span>` : ""}
      ${DESDE ? `<span>${icono("medalla")}Desde ${DESDE}</span>` : ""}
    </div>
  </div></div>
</section>
<div class="franja" role="presentation"></div>
<section class="ventajas" aria-label="Por qué ${esc(cfg.nombre)}"><div class="wrap"><ul>
  <li>${icono("lista")}<span>Cotización sin compromiso<small>Envíanos tu lista completa</small></span></li>
  <li>${icono(WA ? "chat" : "telefono")}<span>${WA ? "Atención por WhatsApp" : "Atención por teléfono"}<small>${esc(telVisible)}</small></span></li>
  <li>${icono("pin")}<span>En el centro de ${esc(cfg.ciudad)}<small>${esc(cfg.referencia)}</small></span></li>
  ${DESDE ? `<li>${icono("medalla")}<span>Más de ${ANIOS} años<small>Atendiendo en ${esc(cfg.ciudad)} desde ${DESDE}</small></span></li>` : ""}
</ul></div></section>

<section class="seccion"><div class="wrap historia">
  ${hayImg("historia.webp") ? `<figure class="historia-foto" data-aparecer><img src="${img("historia.webp")}" alt="" loading="lazy" decoding="async">${DESDE ? `<div class="sello"><small>Desde</small><b>${DESDE}</b></div>` : ""}</figure>` : ""}
  <div data-aparecer>
    <span class="kicker">${DESDE ? `Desde ${DESDE} en ${esc(cfg.ciudad)}` : `Ferretería en ${esc(cfg.ciudad)}`}</span>
    <h2>${DESDE ? `Más de ${ANIOS} años abasteciendo obras en ${esc(cfg.ciudad)}` : `Tu ferretería en el centro de ${esc(cfg.ciudad)}`}</h2>
    <p>${DESDE ? `${esc(cfg.nombre)} atiende en ${esc(cfg.ciudad)} desde ${DESDE}. ` : ""}En nuestra matriz, ${esc(cfg.referencia.charAt(0).toLowerCase() + cfg.referencia.slice(1))}, atendemos a electricistas, maestros de obra y familias que necesitan material para su proyecto.</p>
    ${DESDE ? chipPreview("Año tomado del registro del SRI · confirmar con el dueño") : ""}
    ${giro.length ? `<ul class="giro">${giro.map((g, i) => `<li>${icono(["electricidad", "herramientas", "caja"][i] || "check")}${esc(g)}</li>`).join("")}</ul>` : ""}
    <div class="acciones"><a class="enlace-flecha" href="${u("contacto/")}">Cómo llegar a la tienda${icono("flecha")}</a></div>
  </div>
</div></section>

<section class="seccion seccion-blanca"><div class="wrap">
  <div class="seccion-cabeza"><div><span class="kicker">Catálogo</span><h2>Categorías</h2><p>${PREVIEW ? "Vista previa: se muestran también las categorías por validar del kit. En la versión publicada solo aparecen las que tienen productos aprobados." : "Encuentra lo que necesitas para tu proyecto."}</p></div><a class="btn btn-borde-osc" href="${u("catalogo/")}">Todo el catálogo</a></div>
  ${categorias.length ? `<div class="cats">${categorias.map(tarjetaCategoria).join("")}</div>` : `<div class="vacio"><h3>Catálogo en actualización</h3><p>Estamos cargando nuestros productos. Mientras tanto, pídenos tu cotización.</p></div>`}
</div></section>

${destacados.length ? `<section class="seccion"><div class="wrap">
  <div class="seccion-cabeza"><div><span class="kicker">Destacados</span><h2>Productos destacados</h2><p>Agrégalos a tu lista y te confirmamos precio y disponibilidad.</p></div><a class="enlace-flecha" href="${u("catalogo/")}">Ver todo${icono("flecha")}</a></div>
  <div class="grid">${destacados.map(tarjeta).join("")}</div>
</div></section>` : ""}

<section class="seccion seccion-blanca"><div class="wrap pasos">
  <div data-aparecer>
    <span class="kicker">Así de simple</span>
    <h2>Cotiza en 3 pasos</h2>
    <ol>
      <li><div><b>Elige tus productos</b><span>Agrégalos a tu lista desde el catálogo, o escribe lo que necesitas con medidas y cantidades.</span></div></li>
      <li><div><b>Envíanos tu lista</b><span>${WA ? "Por WhatsApp, con un solo toque." : "Cópiala y llámanos, o pásala por la tienda."}</span></div></li>
      <li><div><b>Te confirmamos</b><span>Precio y disponibilidad reales, y retiras en la tienda del centro.</span></div></li>
    </ol>
    <div class="acciones"><a class="btn btn-rojo" href="${u("cotizacion/")}">${icono("lista")}Empezar mi lista</a></div>
  </div>
  ${hayImg("cotizar.webp") ? `<figure class="pasos-foto" data-aparecer><img src="${img("cotizar.webp")}" alt="" loading="lazy" decoding="async"><figcaption>${icono("check")}<span>Sin pagos en línea<small>Tu lista sale desde tu propio teléfono.</small></span></figcaption></figure>` : ""}
</div></section>

<section class="pro">
  ${hayImg("pro.webp") ? `<img class="pro-fondo" src="${img("pro.webp")}" srcset="${img("pro-800.webp")} 800w, ${img("pro.webp")} 1280w" sizes="100vw" alt="" loading="lazy" decoding="async">` : ""}
  <div class="wrap"><div class="pro-texto" data-aparecer>
    <span class="kicker">Para profesionales</span>
    <h2>¿Maestro de obra, electricista <em>o contratista?</em></h2>
    <p>Envíanos la lista completa de tu obra y te cotizamos todo en un solo mensaje: productos, medidas y cantidades.</p>
    <ul><li>${icono("check")}Una sola lista para toda la obra</li><li>${icono("check")}Respuesta con precio y disponibilidad</li><li>${icono("check")}Retiro en la tienda del centro</li></ul>
    <div class="acciones"><a class="btn btn-amarillo" href="${u("cotizacion/")}">Enviar mi lista${icono("flecha")}</a></div>
  </div></div>
</section>

<section class="seccion"><div class="wrap">${bloqueUbicacion()}</div></section>`,
});

paginas["catalogo/index.html"] = layout({
  titulo: "Catálogo", ruta: "catalogo/", activo: "catalogo/",
  descripcion: `Catálogo de ${cfg.nombre} ${cfg.ciudad}: ${categorias.filter((c) => c.n).map((c) => c.nombre.toLowerCase()).join(", ") || "herramientas y materiales"}. Arma tu lista y cotiza.`,
  cuerpo: `${cabezaPagina({ titulo: "Catálogo", migas: [["", "Catálogo"]], fondo: "catalogo.webp", texto: "Busca por nombre o filtra por categoría. Agrega a tu lista y te confirmamos precio y disponibilidad." })}
<div class="wrap">
<section class="seccion" style="padding-top:0">
  ${productos.length ? `
  <div class="filtros" role="search">
    <div class="campo"><label for="buscar">Buscar</label><input id="buscar" type="search" placeholder="Ej.: cable, breaker, escalera…" autocomplete="off"></div>
    <div class="campo"><label for="f-categoria">Categoría</label><select id="f-categoria"><option value="">Todas</option>${categorias.filter((c) => c.n).map((c) => `<option value="${esc(c.slug)}">${esc(c.nombre)}</option>`).join("")}</select></div>
    <div class="campo"><label for="f-marca">Marca</label><select id="f-marca"${marcas.length ? "" : " disabled"}><option value="">Todas</option>${marcas.map((m) => `<option>${esc(m)}</option>`).join("")}</select></div>
  </div>
  ${categorias.filter((c) => c.n).length > 1 ? `<div class="pildoras" role="group" aria-label="Categorías"><button type="button" data-pildora="" aria-pressed="true">Todas</button>${categorias.filter((c) => c.n).map((c) => `<button type="button" data-pildora="${esc(c.slug)}" aria-pressed="false">${esc(c.nombre)}</button>`).join("")}</div>` : ""}
  <p id="resultado" class="resultado" aria-live="polite"></p>
  <div class="grid">${productos.map(tarjeta).join("")}</div>
  <div id="sin-resultados" class="vacio" hidden><h3>No encontramos ese producto en el catálogo en línea</h3><p>Tenemos más productos en tienda. Escríbelo en tu cotización y te respondemos.</p><a class="btn btn-rojo" href="${u("cotizacion/")}">Pedir cotización</a></div>`
  : `<div class="vacio" style="margin-top:36px"><h3>Catálogo en actualización</h3><p>Estamos cargando nuestros productos. Escríbenos lo que necesitas y te cotizamos.</p><a class="btn btn-rojo" href="${u("cotizacion/")}">Pedir cotización</a></div>`}
  <div class="mas-en-tienda"><div><b>¿No ves lo que buscas?</b>En la tienda hay más productos de los que aparecen aquí. Escríbelo en tu cotización.</div><a class="btn btn-amarillo" href="${u("cotizacion/")}">Pedir cotización</a></div>
</section></div>`,
});

for (const p of productos) {
  const relacionados = productos.filter((x) => x.catSlug === p.catSlug && x.sku !== p.sku).slice(0, 4);
  const disp = p.stock == null ? ["", "Consulta disponibilidad"] : p.stock > 0 ? ["disp-si", `Disponible en tienda${p.fecha ? ` (verificado el ${fmtFecha(p.fecha)})` : ""}`] : ["disp-no", "Agotado por ahora · consúltanos"];
  const ldProducto = {
    "@context": "https://schema.org", "@type": "Product", name: p.nombre, sku: p.sku, category: p.categoria,
    ...(p.descripcion && { description: p.descripcion }),
    ...(p.marca && { brand: { "@type": "Brand", name: p.marca } }),
    ...(p.modelo && { model: p.modelo }),
    ...(URL_BASE && p.fotos.length && { image: p.fotos.map((f) => abs(`img/productos/${encodeURIComponent(f)}`)) }),
    ...(p.precio != null && p.aprobado && {
      offers: {
        "@type": "Offer", priceCurrency: "USD", price: p.precio.toFixed(2), ...(URL_BASE && { url: abs(`productos/${p.slug}/`) }),
        ...(p.stock != null && { availability: p.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock" }),
        seller: { "@type": "Organization", name: cfg.nombre_completo },
      },
    }),
  };
  const migasLD = URL_BASE ? [{
    "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inicio", item: abs("") },
      { "@type": "ListItem", position: 2, name: "Catálogo", item: abs("catalogo/") },
      { "@type": "ListItem", position: 3, name: p.nombre, item: abs(`productos/${p.slug}/`) },
    ],
  }] : [];
  const specs = [["Código", p.sku], ["Categoría", p.categoria], ["Marca", p.marca], ["Modelo", p.modelo], ["Garantía", p.garantia]].filter(([, v]) => v);
  const referencial = !p.fotos.length && imgCat(p.catSlug);

  paginas[`productos/${p.slug}/index.html`] = layout({
    titulo: p.nombre, ruta: `productos/${p.slug}/`, og: "product", ld: [ldProducto, ...migasLD],
    descripcion: (p.descripcion ? p.descripcion.slice(0, 120) + " " : `${p.nombre}${p.marca ? ` ${p.marca}` : ""}. `) + `Cotiza en ${cfg.nombre}, ${cfg.ciudad}.`,
    cuerpo: `<div class="wrap">
<nav class="migas" aria-label="Ruta"><ol><li><a href="${u()}">Inicio</a></li><li><a href="${u("catalogo/")}">Catálogo</a></li><li><a href="${u(`catalogo/?cat=${p.catSlug}`)}">${esc(p.categoria)}</a></li><li aria-current="page">${esc(p.nombre)}</li></ol></nav>
<article class="ficha" data-ficha-sku="${esc(p.sku)}" data-ficha-categoria="${esc(p.categoria)}">
  <div>
    <div class="galeria-principal">${p.fotos.length ? `<img id="foto-principal" src="${u(`img/productos/${encodeURIComponent(p.fotos[0])}`)}" alt="${esc(p.nombre)}">` : foto(p)}</div>
    ${referencial ? `<p class="nota-foto">Imagen referencial de la categoría: el producto real puede variar. Confírmalo al cotizar.</p>` : ""}
    ${p.fotos.length > 1 ? `<div class="miniaturas">${p.fotos.map((f, i) => `<button type="button" data-mini="${u(`img/productos/${encodeURIComponent(f)}`)}" data-alt="${esc(p.nombre)} — foto ${i + 1}" aria-current="${i === 0}" aria-label="Ver foto ${i + 1}"><img src="${u(`img/productos/${encodeURIComponent(f)}`)}" alt="" loading="lazy"></button>`).join("")}</div>` : ""}
  </div>
  <div>
    ${PREVIEW && pendiente(p) ? `<div class="nota-preview"><b>Pendiente de validación — no se publicará así.</b><br>Falta: ${esc(p.faltantes.join(", "))}.${p.fuente ? ` Fuente: <a href="${esc(p.fuente)}" rel="noopener">referencia histórica</a>.` : ""}</div>` : ""}
    <span class="prod-cat">${esc(p.categoria)}</span>
    <h1>${esc(p.nombre)}</h1>
    <div class="ficha-meta">${p.marca ? `<span class="chip">${esc(p.marca)}</span>` : ""}${p.modelo ? `<span class="chip">Modelo ${esc(p.modelo)}</span>` : ""}<span class="chip">Cód. ${esc(p.sku)}</span></div>
    <div class="caja caja-precio">
      ${p.precio != null ? `<div class="precio">${fmtPrecio(p.precio)}</div><p>Precio referencial${p.fecha ? ` al ${fmtFecha(p.fecha)}` : ""}. Se confirma al cotizar.</p>` : `<div class="precio precio-consulta">Consulta precio</div><p>Te confirmamos precio y disponibilidad al cotizar.</p>`}
      <div class="disp ${disp[0]}">${disp[1]}</div>
      <div class="fila-compra">
        <div class="cantidad"><button type="button" data-paso="-1" data-para="cant" aria-label="Quitar uno">−</button><input id="cant" type="number" min="1" max="999" value="1" inputmode="numeric" aria-label="Cantidad"><button type="button" data-paso="1" data-para="cant" aria-label="Agregar uno">+</button></div>
        <button class="btn btn-rojo" type="button" data-agregar data-cantidad-de="cant" data-sku="${esc(p.sku)}" data-nombre="${esc(p.nombre)}" data-url="${p.url}">${icono("lista")}Agregar a cotización</button>
      </div>
      <div class="fila-compra">${WA ? `<a class="btn btn-verde" href="https://wa.me/${WA}" data-consulta-directa data-sku="${esc(p.sku)}" data-nombre="${esc(p.nombre)}" rel="noopener">${icono("chat")}Consultar por WhatsApp</a>` : TEL ? `<a class="btn btn-borde-osc" href="tel:${esc(TEL)}">${icono("telefono")}Llamar: ${esc(telVisible)}</a>` : ""}</div>
    </div>
    <div class="caja">
      <h2 style="font-size:1.5rem">Descripción</h2>
      ${p.descripcion ? `<p>${esc(p.descripcion)}</p>` : `<p>${PREVIEW ? '<span class="chip chip-alerta">Descripción pendiente: completar con la ficha del fabricante</span>' : "Consúltanos por los detalles técnicos de este producto."}</p>`}
      ${p.caracteristicas.length ? `<h3>Características</h3><ul class="lista-car">${p.caracteristicas.map((c) => `<li>${esc(c)}</li>`).join("")}</ul>` : ""}
      <table class="specs"><tbody>${specs.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${esc(v)}</td></tr>`).join("")}</tbody></table>
    </div>
  </div>
</article>
${relacionados.length ? `<section style="padding-bottom:64px"><div class="seccion-cabeza"><div><span class="kicker">${esc(p.categoria)}</span><h2>También en ${esc(p.categoria)}</h2></div></div><div class="grid">${relacionados.map(tarjeta).join("")}</div></section>` : ""}
</div>`,
  });
}

paginas["cotizacion/index.html"] = layout({
  titulo: "Mi cotización", ruta: "cotizacion/", activo: "cotizacion/",
  descripcion: `Arma tu lista de productos y envíala a ${cfg.nombre} ${cfg.ciudad}. Te confirmamos precio y disponibilidad.`,
  cuerpo: `${cabezaPagina({ titulo: "Mi cotización", migas: [["", "Mi cotización"]], fondo: "cotizar.webp", texto: "Revisa tu lista y envíala. Te respondemos con precio y disponibilidad. <b>Sin pagos en línea.</b>" })}
<div class="wrap">
<div class="cot">
  <section aria-label="Productos de tu lista">
    <div id="cot-vacia" class="vacio" hidden><h3>Tu lista está vacía</h3><p>Agrega productos desde el catálogo, o escribe en «¿Necesitas algo más?» lo que buscas.</p><a class="btn btn-rojo" href="${u("catalogo/")}">Ir al catálogo</a></div>
    <ul id="cot-items" class="cot-items"></ul>
  </section>
  <aside id="cot-panel" class="cot-panel caja">
    <h2 style="font-size:1.7rem">Enviar mi lista</h2>
    <div class="campo"><label for="cot-nota">¿Necesitas algo más?</label><textarea id="cot-nota" placeholder="Productos que no están en el catálogo, medidas, cantidades…"></textarea></div>
    <div class="campo"><label for="cot-obra">¿Para qué trabajo? (opcional)</label><input id="cot-obra" type="text" placeholder="Ej.: instalación eléctrica, pintura de casa…"></div>
    <div class="campo"><label for="cot-nombre">Tu nombre (opcional)</label><input id="cot-nombre" type="text" autocomplete="given-name"></div>
    <p style="margin:6px 0"><small>Así se verá tu mensaje:</small></p>
    <div id="cot-mensaje" class="mensaje-previo" aria-live="polite"></div>
    <div class="acciones" style="margin-top:14px">
      ${WA ? `<button id="cot-enviar" class="btn btn-verde" type="button">${icono("chat")}Enviar por WhatsApp</button>` : `<button id="cot-copiar" class="btn btn-rojo" type="button">${icono("lista")}Copiar mi lista</button>${TEL ? `<a class="btn btn-borde-osc" href="tel:${esc(TEL)}">${icono("telefono")}Llamar</a>` : ""}`}
    </div>
    <p id="cot-estado" class="aviso aviso-ok" role="status" hidden></p>
    <p style="margin-top:12px"><small>Este sitio no guarda tus datos: el mensaje sale desde tu propio teléfono. <a href="${u("politicas/")}">Privacidad</a>.</small></p>
  </aside>
</div></div>`,
});

paginas["contacto/index.html"] = layout({
  titulo: "Contacto y ubicación", ruta: "contacto/", activo: "contacto/", ld: [negocioLD()],
  descripcion: `Dirección, teléfono y mapa de ${cfg.nombre_completo}: ${cfg.direccion}, ${cfg.ciudad}. ${cfg.referencia}.`,
  cuerpo: `${cabezaPagina({ titulo: "Contacto", migas: [["", "Contacto"]], fondo: "hero.webp", texto: `${esc(cfg.direccion)}, ${esc(cfg.ciudad)} · ${esc(cfg.referencia)}.` })}
<div class="wrap"><section class="seccion">${bloqueUbicacion("Cómo llegar")}</section></div>`,
});

paginas["politicas/index.html"] = layout({
  titulo: "Privacidad y condiciones", ruta: "politicas/",
  descripcion: `Política de privacidad y condiciones de cotización de ${cfg.nombre_completo}.`,
  cuerpo: `${cabezaPagina({ titulo: "Privacidad y condiciones", migas: [["", "Privacidad y condiciones"]] })}
<div class="wrap prosa">
<h2>Cotizaciones</h2>
<p>Este sitio es un catálogo informativo: no vende ni cobra en línea. Los precios mostrados son referenciales a la fecha indicada; el precio, la disponibilidad y las características se confirman al momento de cotizar.</p>
<h2>Imágenes</h2>
<p>Las fotografías de portada, categorías y secciones son ilustrativas y fueron generadas con inteligencia artificial. Cuando un producto aún no tiene foto propia se muestra la imagen de su categoría, rotulada como «Imagen referencial»: el producto real puede variar.</p>
<h2>Tus datos</h2>
<p>Tu lista de cotización se guarda solo en tu navegador. Cuando la envías, el mensaje sale desde tu propio teléfono o lo copias tú; este sitio no almacena tu nombre ni tu número.</p>
<p>${cfg.ga4_id ? "Si lo aceptas, usamos Google Analytics para contar visitas y saber qué productos interesan más, sin datos personales. Puedes rechazarlo y el sitio funciona igual." : "Este sitio no usa cookies de analítica ni de publicidad."}</p>
<p>Si nos escribes, usamos tus datos solo para responder tu consulta, conforme a la Ley Orgánica de Protección de Datos Personales del Ecuador. Puedes pedir acceso, corrección o eliminación de tus datos ${TEL ? `llamando al ${esc(telVisible)}` : "en la tienda"}${cfg.correo ? ` o escribiendo a ${esc(cfg.correo)}` : ""}.</p>
<h2>Mapa</h2>
<p>El mapa de ubicación lo sirve Google Maps y solo se carga si pulsas «Ver mapa».</p>
</div>`,
});

paginas["404.html"] = layout({
  titulo: "Página no encontrada", ruta: "404.html", descripcion: "Página no encontrada.",
  cuerpo: `${cabezaPagina({ titulo: "No encontramos esta página", migas: [["", "Página no encontrada"]], fondo: "catalogo.webp", texto: "Puede que el producto ya no esté en el catálogo en línea." })}
<div class="wrap prosa"><div class="acciones" style="margin-top:0"><a class="btn btn-rojo" href="${u("catalogo/")}">Ir al catálogo</a><a class="btn btn-borde-osc" href="${u("cotizacion/")}">Pedir cotización</a></div></div>`,
});

/* ───────────── escribir ───────────── */
fs.rmSync(SALIDA, { recursive: true, force: true });
const escribir = (rel, contenido) => { const f = path.join(SALIDA, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, contenido); };
for (const [rel, html] of Object.entries(paginas)) escribir(rel, html);

fs.cpSync(path.join(AQUI, "src", "fonts"), path.join(SALIDA, "assets", "fonts"), { recursive: true });
for (const f of ["styles.css", "app.js", "favicon.svg"]) fs.copyFileSync(path.join(AQUI, "src", f), path.join(SALIDA, "assets", f));
if (fs.existsSync(DIR_DISENO)) for (const f of fs.readdirSync(DIR_DISENO).filter((f) => /\.(webp|jpe?g|png|svg)$/i.test(f)))
  escribir(`assets/img/${f}`, fs.readFileSync(path.join(DIR_DISENO, f)));
if (cfg.logo && fs.existsSync(path.join(AQUI, "src", cfg.logo))) escribir(cfg.logo, fs.readFileSync(path.join(AQUI, "src", cfg.logo)));
for (const p of productos) for (const f of p.fotos) escribir(`img/productos/${f}`, fs.readFileSync(path.join(DIR_IMG, f)));
escribir(".nojekyll", "");   // GitHub Pages: servir la carpeta tal cual

if (PREVIEW) escribir("robots.txt", "User-agent: *\nDisallow: /\n");
else {
  escribir("robots.txt", `User-agent: *\nAllow: /\n${URL_BASE ? `Sitemap: ${abs("sitemap.xml")}\n` : ""}`);
  if (URL_BASE) {
    const urls = ["", "catalogo/", "contacto/", "cotizacion/", "politicas/"].map((r) => ({ loc: abs(r), lastmod: HOY }))
      .concat(productos.map((p) => ({ loc: abs(`productos/${p.slug}/`), lastmod: p.fecha || HOY })));
    escribir("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((x) => `  <url><loc>${esc(x.loc)}</loc><lastmod>${x.lastmod}</lastmod></url>`).join("\n")}\n</urlset>\n`);
  } else avisos.push("sitio.config.json: falta url_base (dominio). Sin él no hay sitemap.xml ni URL canónicas.");
}

/* Fichas por SKU para Calíope (todas, con su estado y lo que falta) */
const dirFichas = path.join(RAIZ, "caliope", "fichas");
fs.mkdirSync(dirFichas, { recursive: true });
for (const p of todos) {
  fs.writeFileSync(path.join(dirFichas, `${p.sku}.json`), JSON.stringify({
    sku: p.sku, nombre: p.nombre, marca: p.marca || null, modelo: p.modelo || null, categoria: p.categoria,
    descripcion: p.descripcion || null, caracteristicas: p.caracteristicas, precio_usd: p.precio, stock: p.stock,
    garantia: p.garantia || null, fotos: p.imagenes.map((f) => `imagenes/${f}`), permiso_fotos: p.permisoImagen,
    fecha_verificacion: p.fecha || null, aprobado_publicacion: p.aprobado, apto_para_anuncio: p.aprobado && p.permisoImagen && p.imagenes.length > 0,
    falta: p.faltantes, url_producto: URL_BASE ? abs(`productos/${p.slug}/`) : null,
    contacto: { telefono: TEL, telefono_confirmado: !!cfg.telefono_confirmado, whatsapp: WA || null, direccion: `${cfg.direccion}, ${cfg.ciudad}`, referencia: cfg.referencia },
    generado: HOY,
  }, null, 2) + "\n");
}

/* ───────────── informe ───────────── */
const ok = todos.filter((p) => p.aprobado).length;
console.log(`\n${PREVIEW ? "VISTA PREVIA" : "VERSIÓN PARA PUBLICAR"} → ${path.relative(RAIZ, SALIDA)}/${BASE !== "/" ? `  (ruta base ${BASE})` : ""}`);
console.log(`  Productos en inventario: ${todos.length} · aprobados: ${ok} · en esta salida: ${productos.length}`);
console.log(`  Páginas: ${Object.keys(paginas).length} · fichas para Calíope: caliope/fichas/ (${todos.length})`);
if (!WA) console.log("  WhatsApp: sin confirmar → la cotización se copia y se muestra el teléfono.");
if (errores.length) { console.log(`\n  Errores por fila (${errores.length}):`); errores.forEach((e) => console.log("   ✖ " + e)); }
if (avisos.length) { console.log(`\n  Avisos (${avisos.length}):`); avisos.forEach((a) => console.log("   ! " + a)); }
if (!PREVIEW && !ok) console.log("\n  ⚠ Ningún producto aprobado: la versión publicada mostrará «Catálogo en actualización».");
console.log("");
