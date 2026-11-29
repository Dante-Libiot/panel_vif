"""Inicio y Cómo funciona del panel v4, con datos reales de la prueba oficial (2025 T4).

Uso: python3 armar_vistas.py <carpeta_ENTREGA_3> <carpeta_datos_graficos>
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("svg")
import matplotlib.pyplot as plt
import pandas as pd

entrega, graficos = Path(sys.argv[1]), Path(sys.argv[2])
aqui = Path(__file__).parent

VIOLETA, CARBON, GRIS_MEDIO, MAGENTA = "#6F3A8D", "#2D2930", "#AAA4AC", "#B51E82"
plt.rcParams.update({"font.family": "Inter", "font.size": 12, "text.color": CARBON, "axes.edgecolor": CARBON,
                     "axes.linewidth": 0.8, "xtick.color": CARBON, "ytick.color": CARBON,
                     "axes.spines.top": False, "axes.spines.right": False, "svg.fonttype": "none"})


def n(x, d=0):
    return f"{x:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")


base = pd.read_csv(entrega / "datos/entrada/base_modelamiento.csv", dtype={"codigo_comuna": str})
alerta = pd.read_csv(entrega / "resultados/alerta_2025.csv", dtype={"codigo_comuna": str})
reg = pd.read_excel(entrega / "datos/entrada/poblacion_ine_comunas.xlsx", usecols=["Comuna", "Nombre Region"]).drop_duplicates()
region = dict(zip(reg["Comuna"].astype(str).str.zfill(5), reg["Nombre Region"]))
prueba = pd.read_csv(graficos / "prueba_2025.csv")
mae = dict(zip(prueba["orden"], prueba["mae"]))
grupos = pd.read_csv(graficos / "grupos_2025.csv")

t4 = alerta[alerta["trimestre"].eq(4)]
total_t4 = t4["prediccion"].sum()
alertas = t4[t4["alerta_modelo"]].sort_values("aumento_predicho", ascending=False)

# Serie nacional para la portada del inicio
pais = base[base["ano"] >= 2020].groupby(["ano", "trimestre"])["victimas_mujeres_vif"].sum().reset_index()
conocido = pais.iloc[:-1]
fig, ax = plt.subplots(figsize=(6.2, 3.3))
ax.plot(range(len(conocido)), conocido["victimas_mujeres_vif"], color="#FFFFFF", lw=3.2)
ult = len(conocido)
ax.plot([ult - 1, ult], [conocido["victimas_mujeres_vif"].iloc[-1], total_t4], color="#FFFFFF", lw=2, ls=(0, (2, 2.5)), alpha=0.8)
ax.plot([ult], [total_t4], marker="s", ms=13, color=MAGENTA, mec="#FFFFFF", mew=2.5)
for lado in ("left", "bottom", "top", "right"):
    ax.spines[lado].set_visible(False)
ax.set_xticks([0, ult], ["2020", "2025 T4"])
ax.tick_params(axis="x", colors="#FFFFFF", length=0, labelsize=12, pad=8)
ax.set_yticks([])
fig.tight_layout()
fig.savefig(aqui / "figuras" / "portada_pais.svg", transparent=True)
plt.close(fig)

# Barras del error de 2025, estilo de las presentaciones
filas = [("Repetir el trimestre anterior", mae[0], GRIS_MEDIO), ("Repetir el mismo trimestre\ndel año anterior", mae[1], GRIS_MEDIO),
         ("Este pronóstico", mae[3], VIOLETA)]
fig, ax = plt.subplots(figsize=(7.2, 2.6))
ax.barh(range(3), [f[1] for f in filas], color=[f[2] for f in filas], height=0.55)
for i, (_, v, _) in enumerate(filas):
    ax.text(v + 0.15, i, n(v, 2), va="center", fontsize=12)
ax.set_yticks(range(3), [f[0] for f in filas])
ax.set_xlim(0, 12.5)
ax.set_xlabel("Registros de error por comuna y trimestre en 2025")
ax.tick_params(axis="y", length=0)
ax.spines["left"].set_visible(False)
fig.patch.set_alpha(0)
ax.set_facecolor("none")
fig.tight_layout()
fig.savefig(aqui / "figuras" / "error_2025.svg")
fig.set_size_inches(4.8, 3.4)
ax.tick_params(labelsize=13)
ax.set_xlabel("Error por comuna y trimestre", fontsize=13)
for t in ax.texts:
    t.set_fontsize(13)
fig.tight_layout()
fig.savefig(aqui / "figuras" / "error_2025_movil.svg")
plt.close(fig)

BARRA = '''<div class="barra"><span class="marca"><img src="figuras/logo_blanco.svg" alt="">Pronóstico comunal de VIF</span>
      <nav><a{a1} href="#">Buscar comuna</a><a{a2} href="#">Cómo funciona</a></nav></div>'''
PIE = '<footer><span>Fuente: CEAD e INE. Cuenta registros administrativos, no toda la VIF que ocurre.</span><span>Grupo 7, Data Science UDP 2026</span></footer>'


def pagina(titulo, portada, cuerpo):
    return f"""<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<link rel="icon" href="figuras/logo.svg">
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<header class="portada"><div class="ancho">
{portada}
</div></header>
<main class="ancho">
{cuerpo}
  {PIE}
</main>
</body>
</html>
"""


# Inicio
orden_regiones = ["15", "01", "02", "03", "04", "05", "13", "06", "07", "16", "08", "09", "14", "10", "11", "12"]
comunas = t4[["codigo_comuna", "comuna", "alerta_modelo"]].copy()
comunas["orden"] = comunas["codigo_comuna"].str[:2].map({r: i for i, r in enumerate(orden_regiones)})
comunas = comunas.sort_values(["orden", "codigo_comuna"])
celdas = "".join(f'<i{" class=alta" if a else ""} title="{c}"></i>' for c, a in zip(comunas["comuna"], comunas["alerta_modelo"]))
lista = "".join(
    f'<a href="#"><div>{r.comuna}<span>{region[r.codigo_comuna]}</span></div><b>+{n(r.aumento_predicho)}</b></a>'
    for r in alertas.itertuples())
inicio = pagina("Pronóstico comunal de VIF", f"""
    {BARRA.format(a1=' class="activo"', a2='')}
    <div class="contenido">
      <p class="rotulo">Para municipalidades</p>
      <h1 class="titulo">Cuántas mujeres se registrarán como víctimas de VIF en tu comuna el próximo trimestre</h1>
      <div class="buscar"><label>Busca tu comuna</label><div class="campo">Ej.: Puente Alto</div>
        <p class="ejemplos"><a href="#">Quilicura</a><a href="#">Alto Hospicio</a><a href="#">Zapallar</a></p></div>
    </div>
    <div class="mosaico"><div class="celdas">{celdas}</div><p>346 comunas, en magenta las {len(alertas)} con aumento alto</p></div>
    <div class="pie-portada">
      <div><p class="rotulo">Todo Chile en 2025 T4</p><b>{n(total_t4)}</b><p>mujeres registradas esperadas</p></div>
      <div><p class="rotulo">Aumento alto esperado</p><b>{len(alertas)}</b><p>comunas</p></div>
      <div><p class="rotulo">Error medio en 2025</p><b>{n(mae[3], 2)}</b><p>registros por comuna</p></div>
    </div>""", f"""
  <section class="seccion">
    <h2>Comunas con aumento alto esperado en 2025 T4</h2>
    <p class="nota-seccion">Aumento frente al mismo trimestre de 2024.</p>
    <div class="lista-alertas">{lista}</div>
  </section>
  <section class="seccion dos-col">
    <div><h2>Error en 2025</h2><p class="nota-seccion" style="margin-top:0">Pronosticado sin conocer ese año.</p></div>
    <picture class="figura"><source media="(max-width: 640px)" srcset="figuras/error_2025_movil.svg"><img src="figuras/error_2025.svg" alt=""></picture>
  </section>""")
(aqui / "inicio.html").write_text(inicio, encoding="utf-8")

# Cómo funciona
filas_d = [("Validación 1", ["ent", "ent", "val", "", "", ""]), ("Validación 2", ["ent", "ent", "ent", "val", "", ""]),
           ("Validación 3", ["ent", "ent", "ent", "ent", "val", ""]), ("Prueba final", ["ent", "ent", "ent", "ent", "ent", "pru"])]
esc = "<span></span>" + "".join(f'<span class="anio">{a}</span>' for a in range(2020, 2026))
for rot, tipos in filas_d:
    esc += f'<span class="rot">{rot}</span>' + "".join(f'<span class="c {t}"></span>' if t else "<span></span>" for t in tipos)
anos = [("2022", 10.32), ("2023", 9.23), ("2024", 9.54), ("2025", mae[3])]
cifras_anos = "".join(f'<div><b>{n(v, 2)}</b><span>{a}{" (prueba final)" if a == "2025" else ""}</span></div>' for a, v in anos)
nombres = ["Más chicas", "Chicas a medianas", "Medianas a grandes", "Más grandes"]
cifras_grupos = "".join(
    f'<div><b>{n(m, 1)}</b><small>{n(r, 0)} % de lo registrado</small><span>{nom}</span></div>'
    for nom, m, r in zip(nombres, grupos["mae_bosque"], grupos["relativo_bosque"]))
como = pagina("Cómo funciona", f"""
    {BARRA.format(a1='', a2=' class="activo"')}
    <div class="contenido corto">
      <p class="rotulo">Pronóstico comunal de VIF</p>
      <h1>Cómo funciona</h1>
    </div>""", f"""
  <section class="seccion">
    <h2>Qué mira</h2>
    <dl class="tabla-rotulos">
      <dt>Último trimestre</dt><dd>Mujeres registradas como víctimas de VIF en la comuna</dd>
      <dt>Hace un año</dt><dd>Lo registrado el mismo trimestre del año anterior</dd>
      <dt>Población</dt><dd>Mujeres de la comuna según las proyecciones del INE</dd>
      <dt>Edad</dt><dd>Cómo se reparten esas mujeres en seis rangos de edad</dd>
      <dt>Trimestre</dt><dd>Qué trimestre del año es</dd>
    </dl>
  </section>
  <section class="seccion dos-col">
    <div><h2>Cómo se probó</h2><p class="nota-seccion" style="margin-top:0">Siempre entrena con años anteriores. 2025 se usó una sola vez.</p></div>
    <div class="escalera">{esc}</div>
  </section>
  <section class="seccion">
    <h2>Error medio por año</h2>
    <p class="nota-seccion">Registros de error por comuna y trimestre.</p>
    <div class="cifras cuatro">{cifras_anos}</div>
  </section>
  <section class="seccion">
    <h2>Error en 2025 según el tamaño de la comuna</h2>
    <p class="nota-seccion">Las comunas se dividen en cuatro grupos según su población femenina.</p>
    <div class="cifras cuatro">{cifras_grupos}</div>
  </section>
  <section class="seccion">
    <h2>Lo que no hace</h2>
    <ul class="vineta">
      <li>No cuenta la VIF que no se registra</li>
      <li>No identifica personas</li>
      <li>No explica por qué suben o bajan los registros</li>
      <li>Pronostica un solo trimestre hacia adelante</li>
      <li>Suele quedar alto en el segundo trimestre de cada año</li>
    </ul>
  </section>
  <section class="seccion">
    <h2>Equipo</h2>
    <p>Dante Libiot, Felipe Maturana, Miguel Pereira, Edicson Solar y Matías Vásquez. Profesor Andrés Jiménez, Data Science, Universidad Diego Portales.</p>
  </section>""")
(aqui / "como_funciona.html").write_text(como, encoding="utf-8")
print("total T4", n(total_t4), "alertas", len(alertas), "mae", n(mae[3], 2))
