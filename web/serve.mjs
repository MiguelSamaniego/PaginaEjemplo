#!/usr/bin/env node
// Servidor local para revisar el sitio:  node serve.mjs [preview|dist] [puerto]
// Solo escucha en 127.0.0.1 (no expone nada a la red).
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(AQUI, process.argv[2] || "preview");
const PUERTO = Number(process.argv[3] || 8080);
const TIPOS = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2",
  ".xml": "application/xml", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };

http.createServer((req, res) => {
  let ruta = decodeURIComponent(new URL(req.url, "http://x").pathname);
  let f = path.normalize(path.join(DIR, ruta));
  if (!f.startsWith(DIR)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f)) { res.writeHead(404, { "Content-Type": TIPOS[".html"] }); res.end(fs.existsSync(path.join(DIR, "404.html")) ? fs.readFileSync(path.join(DIR, "404.html")) : "404"); return; }
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(f).toLowerCase()] || "application/octet-stream" });
  fs.createReadStream(f).pipe(res);
}).listen(PUERTO, "127.0.0.1", () => console.log(`Sitio (${path.basename(DIR)}) en http://127.0.0.1:${PUERTO}/  — Ctrl+C para detener`));
