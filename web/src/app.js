/* Elektros — interacción del sitio (sin dependencias).
   Cotización guardada en el navegador (localStorage), filtros del catálogo, mensaje para WhatsApp
   y eventos de analítica SIN datos personales (view_item, quote_click, quote_submit). */
(function () {
  "use strict";
  var CLAVE = "elektros_cotizacion";
  var B = document.body.dataset;
  var WHATSAPP = B.whatsapp || "";
  var TEL = B.tel || "";
  var BASE = B.base || "/";

  /* ---------- analítica ---------- */
  function track(evento, datos) {
    datos = datos || {};
    var utm = leerUtm();
    if (utm.utm_campaign) datos.campaign = utm.utm_campaign;
    if (utm.utm_source) datos.source = utm.utm_source;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push(Object.assign({ event: evento }, datos));
    if (typeof window.gtag === "function") window.gtag("event", evento, datos);
  }

  /* ---------- UTM: se guarda la campaña para atribuir la consulta ---------- */
  function leerUtm() {
    try { return JSON.parse(sessionStorage.getItem("elektros_utm") || "{}"); } catch (e) { return {}; }
  }
  (function guardarUtm() {
    var p = new URLSearchParams(location.search), u = {}, hay = false;
    ["utm_source", "utm_medium", "utm_campaign", "utm_content"].forEach(function (k) {
      if (p.get(k)) { u[k] = p.get(k).slice(0, 60); hay = true; }
    });
    if (hay) try { sessionStorage.setItem("elektros_utm", JSON.stringify(u)); } catch (e) {}
  })();

  /* ---------- cotización ---------- */
  function leer() {
    try { var v = JSON.parse(localStorage.getItem(CLAVE) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
  }
  function guardar(items) {
    try { localStorage.setItem(CLAVE, JSON.stringify(items)); } catch (e) {}
    contador();
  }
  function contador() {
    var n = leer().reduce(function (s, i) { return s + (i.cant || 1); }, 0);
    document.querySelectorAll("[data-contador]").forEach(function (el) {
      el.textContent = n;
      if (n) el.removeAttribute("data-vacio"); else el.setAttribute("data-vacio", "");
    });
  }
  function agregar(p, cant) {
    var items = leer(), it = items.find(function (i) { return i.sku === p.sku; });
    if (it) it.cant = Math.min(999, (it.cant || 1) + cant);
    else items.push({ sku: p.sku, nombre: p.nombre, url: p.url, cant: cant });
    guardar(items);
    track("quote_click", { item_id: p.sku, quantity: cant });
    toast("Agregado a tu cotización: " + p.nombre);
  }

  var toastEl, toastT;
  function toast(txt) {
    if (!toastEl) {
      toastEl = document.createElement("div");
      toastEl.className = "toast"; toastEl.setAttribute("role", "status");
      document.body.appendChild(toastEl);
    }
    toastEl.innerHTML = "";
    var s = document.createElement("span"); s.textContent = txt;
    var a = document.createElement("a"); a.href = BASE + "cotizacion/"; a.textContent = "Ver lista";
    toastEl.append(s, a);
    toastEl.classList.add("ver");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("ver"); }, 3200);
  }

  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-agregar]");
    if (b) {
      e.preventDefault();
      var campo = b.dataset.cantidadDe ? document.getElementById(b.dataset.cantidadDe) : null;
      var cant = campo ? Math.max(1, Math.min(999, parseInt(campo.value, 10) || 1)) : 1;
      agregar({ sku: b.dataset.sku, nombre: b.dataset.nombre, url: b.dataset.url }, cant);
      return;
    }
    var paso = e.target.closest("[data-paso]");
    if (paso) {
      var inp = document.getElementById(paso.dataset.para);
      if (inp) inp.value = Math.max(1, Math.min(999, (parseInt(inp.value, 10) || 1) + parseInt(paso.dataset.paso, 10)));
      return;
    }
    var mini = e.target.closest("[data-mini]");
    if (mini) {
      var prin = document.getElementById("foto-principal");
      if (prin) { prin.src = mini.dataset.mini; prin.alt = mini.dataset.alt || prin.alt; }
      mini.parentElement.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-current", x === mini); });
      return;
    }
    var consulta = e.target.closest("[data-consulta-directa]");
    if (consulta && WHATSAPP) {
      e.preventDefault();
      var msg = "Hola " + B.negocio + ", quisiera consultar precio y disponibilidad de: " + consulta.dataset.nombre +
        " (" + consulta.dataset.sku + ")." + refCampana();
      track("quote_submit", { item_id: consulta.dataset.sku, method: "whatsapp_directo" });
      window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
    }
  });

  /* ---------- menú móvil ---------- */
  var menuBtn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (menuBtn && nav) menuBtn.addEventListener("click", function () {
    var abierto = nav.classList.toggle("abierta");
    menuBtn.setAttribute("aria-expanded", abierto);
  });

  /* ---------- ficha: evento view_item ---------- */
  var ficha = document.querySelector("[data-ficha-sku]");
  if (ficha) track("view_item", { item_id: ficha.dataset.fichaSku, item_category: ficha.dataset.fichaCategoria });

  /* ---------- catálogo: búsqueda y filtros ---------- */
  var q = document.getElementById("buscar");
  if (q) {
    var fc = document.getElementById("f-categoria"), fm = document.getElementById("f-marca");
    var tarjetas = Array.prototype.slice.call(document.querySelectorAll("[data-producto]"));
    var res = document.getElementById("resultado"), sinRes = document.getElementById("sin-resultados");
    var norm = function (s) { return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); };
    var p = new URLSearchParams(location.search);
    if (p.get("cat") && fc) fc.value = p.get("cat");
    if (p.get("q")) q.value = p.get("q");
    var pildoras = Array.prototype.slice.call(document.querySelectorAll("[data-pildora]"));
    var filtrar = function () {
      var t = norm(q.value).trim().split(/\s+/).filter(Boolean), c = fc ? fc.value : "", m = fm ? fm.value : "", n = 0;
      tarjetas.forEach(function (el) {
        var ok = (!c || el.dataset.categoria === c) && (!m || el.dataset.marca === m) &&
          t.every(function (w) { return el.dataset.texto.indexOf(w) !== -1; });
        el.hidden = !ok; if (ok) n++;
      });
      pildoras.forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.pildora === c); });
      if (res) res.textContent = n === 1 ? "1 producto" : n + " productos";
      if (sinRes) sinRes.hidden = n !== 0;
    };
    pildoras.forEach(function (b) {
      b.addEventListener("click", function () { if (fc) { fc.value = b.dataset.pildora; filtrar(); } });
    });
    [q, fc, fm].forEach(function (el) { if (el) el.addEventListener("input", filtrar); });
    filtrar();
  }

  /* ---------- página de cotización ---------- */
  function refCampana() {
    var u = leerUtm();
    return u.utm_campaign ? "\n(Ref: " + u.utm_campaign + ")" : "";
  }
  var lista = document.getElementById("cot-items");
  if (lista) {
    var vacia = document.getElementById("cot-vacia"), panel = document.getElementById("cot-panel");
    var previo = document.getElementById("cot-mensaje"), enviar = document.getElementById("cot-enviar");
    var copiar = document.getElementById("cot-copiar"), estado = document.getElementById("cot-estado");
    var fNombre = document.getElementById("cot-nombre"), fObra = document.getElementById("cot-obra"), fNota = document.getElementById("cot-nota");

    var mensaje = function () {
      var items = leer(), l = ["Hola " + B.negocio + ", quisiera cotizar" + (items.length ? ":" : ".")];
      items.forEach(function (i) { l.push("• " + i.cant + " × " + i.nombre + " (" + i.sku + ")"); });
      if (fObra && fObra.value.trim()) l.push("Para: " + fObra.value.trim());
      if (fNota && fNota.value.trim()) l.push("Nota: " + fNota.value.trim());
      if (fNombre && fNombre.value.trim()) l.push("Mi nombre: " + fNombre.value.trim());
      return l.join("\n") + refCampana();
    };
    var pintar = function () {
      var items = leer();
      lista.innerHTML = "";
      items.forEach(function (i, idx) {
        var li = document.createElement("li"); li.className = "cot-item";
        var info = document.createElement("div");
        var a = document.createElement("a"); a.href = i.url || "#"; a.innerHTML = "<b></b>"; a.firstChild.textContent = i.nombre;
        var sm = document.createElement("small"); sm.textContent = "Código " + i.sku;
        info.append(a, sm);
        var cant = document.createElement("div"); cant.className = "cantidad";
        var id = "cant-" + idx;
        cant.innerHTML = '<button type="button" aria-label="Quitar uno">−</button><input type="number" min="1" max="999" inputmode="numeric" aria-label="Cantidad"><button type="button" aria-label="Agregar uno">+</button>';
        var inp = cant.querySelector("input"); inp.id = id; inp.value = i.cant;
        var cambia = function (v) { var it = leer(); it[idx].cant = Math.max(1, Math.min(999, v || 1)); guardar(it); pintar(); };
        cant.children[0].onclick = function () { cambia(i.cant - 1); };
        cant.children[2].onclick = function () { cambia(i.cant + 1); };
        inp.onchange = function () { cambia(parseInt(inp.value, 10)); };
        var q = document.createElement("button"); q.type = "button"; q.className = "quitar"; q.textContent = "Quitar";
        q.onclick = function () { var it = leer(); it.splice(idx, 1); guardar(it); pintar(); };
        li.append(info, cant, q); lista.appendChild(li);
      });
      vacia.hidden = items.length > 0;
      actualizar();
    };
    var hayAlgo = function () { return leer().length > 0 || (fNota && fNota.value.trim() !== ""); };
    var actualizar = function () {
      previo.textContent = mensaje();
      [enviar, copiar].forEach(function (b) { if (b) b.disabled = !hayAlgo(); });
    };
    [fNombre, fObra, fNota].forEach(function (el) { if (el) el.addEventListener("input", actualizar); });

    if (enviar) enviar.addEventListener("click", function () {
      var items = leer(); if (!hayAlgo()) return;
      track("quote_submit", { items: items.length, method: "whatsapp" });
      window.open("https://wa.me/" + WHATSAPP + "?text=" + encodeURIComponent(mensaje()), "_blank", "noopener");
    });
    if (copiar) copiar.addEventListener("click", function () {
      if (!hayAlgo()) return;
      var txt = mensaje();
      var listo = function () { estado.hidden = false; estado.textContent = "Lista copiada. Llámanos" + (TEL ? " al " + B.telVisible : "") + " o pégala en tu mensaje."; };
      track("quote_submit", { items: leer().length, method: "copiar" });
      if (navigator.clipboard) navigator.clipboard.writeText(txt).then(listo, listo); else listo();
    });
    pintar();
  }

  /* ---------- aparición suave de secciones (solo lo que está bajo el pliegue) ---------- */
  var animables = document.querySelectorAll("[data-aparecer]");
  var sinMovimiento = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (animables.length && "IntersectionObserver" in window && !sinMovimiento) {
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.remove("oculto"); io.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    animables.forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("oculto"); io.observe(el); }
    });
  }

  /* ---------- mapa: se carga solo al pedirlo ---------- */
  document.querySelectorAll("[data-mapa]").forEach(function (b) {
    b.addEventListener("click", function () {
      var cont = b.closest(".mapa"), f = document.createElement("iframe");
      f.src = b.dataset.mapa; f.title = "Mapa de ubicación"; f.loading = "lazy"; f.referrerPolicy = "no-referrer-when-downgrade";
      cont.innerHTML = ""; cont.appendChild(f);
    });
  });

  /* ---------- consentimiento de analítica (solo si hay GA4) ---------- */
  var ga = B.ga4;
  if (ga) {
    var cargarGA = function () {
      var s = document.createElement("script"); s.async = true; s.src = "https://www.googletagmanager.com/gtag/js?id=" + ga;
      document.head.appendChild(s);
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date()); window.gtag("config", ga, { anonymize_ip: true });
    };
    var dec = localStorage.getItem("elektros_consent");
    if (dec === "si") cargarGA();
    else if (!dec) {
      var c = document.getElementById("consent");
      if (c) {
        c.classList.add("ver");
        c.querySelector("[data-si]").onclick = function () { localStorage.setItem("elektros_consent", "si"); c.classList.remove("ver"); cargarGA(); };
        c.querySelector("[data-no]").onclick = function () { localStorage.setItem("elektros_consent", "no"); c.classList.remove("ver"); };
      }
    }
  }

  contador();
})();
