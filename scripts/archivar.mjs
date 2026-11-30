// Archiva una versión aprobada en public/versiones/vN (ver 06_versiones.md §3).
// Uso: npm run archivar -- v3 "Ficha de comuna con gráfico y alerta" "Edicson"
import { execFileSync, execSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { chromium } from '@playwright/test';

const [version, cambio, aprobo] = process.argv.slice(2);
const raiz = resolve(import.meta.dirname, '..');
const fallar = (mensaje) => {
  console.error(`archivar: ${mensaje}`);
  process.exit(1);
};
const git = (...args) => execFileSync('git', args, { cwd: raiz, encoding: 'utf8' }).trim();

if (!/^v\d+$/.test(version ?? '') || !cambio || !aprobo) {
  fallar('uso: npm run archivar -- vN "qué cambió" "quién aprobó"');
}
const destino = join(raiz, 'public', 'versiones', version);

// 1. Árbol limpio y versión nueva.
if (git('status', '--porcelain')) fallar('el árbol de git tiene cambios sin commit.');
if (git('tag', '--list', version)) fallar(`el tag ${version} ya existe.`);
if (existsSync(destino)) fallar(`la carpeta public/versiones/${version} ya existe.`);
const commit = git('rev-parse', '--short', 'HEAD');

// 2. Construcción con la base de la versión, sin copiar public/ dentro de sí misma.
const base = `/versiones/${version}/`;
execSync(`npx vite build --base=${base} --mode archivar --outDir public/versiones/${version} --emptyOutDir`, {
  cwd: raiz,
  stdio: 'inherit',
});

// 3. Datos, fuentes y logos de ese día (logo_vif*.svg y .png).
const logos = readdirSync(join(raiz, 'public')).filter((nombre) => nombre.startsWith('logo_vif'));
for (const ruta of ['datos', 'fuentes', ...logos]) {
  const origen = join(raiz, 'public', ruta);
  if (existsSync(origen)) cpSync(origen, join(destino, ruta), { recursive: true });
}

// 4. Capturas a 1440 px, sirviendo public/ con las mismas reescrituras que vercel.json.
const tipos = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};
const publico = join(raiz, 'public');
const servidor = createServer((req, res) => {
  const ruta = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]));
  let archivo = join(publico, ruta);
  if (!archivo.startsWith(publico) || !existsSync(archivo) || statSync(archivo).isDirectory()) {
    const m = ruta.match(/^\/versiones\/(v\d+)\//);
    archivo = m ? join(publico, 'versiones', m[1], 'index.html') : join(publico, 'index.html');
  }
  if (!existsSync(archivo)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'Content-Type': tipos[extname(archivo)] ?? 'application/octet-stream' });
  res.end(readFileSync(archivo));
});
await new Promise((ok) => servidor.listen(4180, '127.0.0.1', ok));
const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage({ viewport: { width: 1440, height: 900 } });
  for (const [ruta, nombre] of [
    [base, 'captura-inicio.png'],
    [`${base}comuna/quilpue`, 'captura-ficha.png'],
  ]) {
    await pagina.goto(`http://127.0.0.1:4180${ruta}`, { waitUntil: 'networkidle' });
    await pagina.screenshot({ path: join(destino, nombre) });
  }
} finally {
  await navegador.close();
  servidor.close();
}

// 5. Índice de versiones y VERSIONES.md.
const fecha = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(new Date());
const rutaIndice = join(publico, 'versiones', 'versiones.json');
const indice = existsSync(rutaIndice) ? JSON.parse(readFileSync(rutaIndice, 'utf8')) : [];
indice.push({ version, fecha, cambio, aprobo, commit });
writeFileSync(rutaIndice, JSON.stringify(indice, null, 2) + '\n');

const rutaRegistro = join(raiz, 'VERSIONES.md');
const fila = `| ${version} | ${fecha} | ${cambio} | ${aprobo} | ${commit} |`;
const lineas = readFileSync(rutaRegistro, 'utf8').trimEnd().split('\n');
const pendiente = lineas.findIndex((l) => l.startsWith(`| ${version} |`));
if (pendiente >= 0) lineas[pendiente] = fila;
else lineas.push(fila);
writeFileSync(rutaRegistro, lineas.join('\n') + '\n');

// 6. Commit y tag.
git('add', '-A');
git('commit', '-m', `Archiva ${version}`);
git('tag', version);
console.log(`archivar: ${version} archivada en public/versiones/${version} (commit ${commit}, aprobó ${aprobo}).`);
