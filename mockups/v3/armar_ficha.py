"""Ficha de comuna v2, con datos reales de la prueba oficial (2025 T4).

Uso: python3 armar_ficha.py <carpeta_ENTREGA_3> <carpeta_datos_graficos> <codigo_comuna> <archivo_salida>
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("svg")
import matplotlib.pyplot as plt
import pandas as pd

entrega, graficos, codigo, salida = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3], sys.argv[4]
aqui = Path(__file__).parent

VIOLETA, CARBON, GRIS, GRIS_CLARO = "#6F3A8D", "#2D2930", "#77717B", "#DED9E0"
plt.rcParams.update({"font.family": "Inter", "font.size": 11, "text.color": CARBON, "axes.edgecolor": CARBON,
                     "axes.linewidth": 0.8, "xtick.color": CARBON, "ytick.color": CARBON,
                     "axes.spines.top": False, "axes.spines.right": False, "svg.fonttype": "none",
                     "axes.facecolor": "none", "figure.facecolor": "none"})


def n(x, d=0):
    return f"{x:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def signo(x):
    return ("+" if x >= 0 else "−") + n(abs(x))


base = pd.read_csv(entrega / "datos/entrada/base_modelamiento.csv", dtype={"codigo_comuna": str})
alerta = pd.read_csv(entrega / "resultados/alerta_2025.csv", dtype={"codigo_comuna": str})
reg = pd.read_excel(entrega / "datos/entrada/poblacion_ine_comunas.xlsx", usecols=["Comuna", "Nombre Region"]).drop_duplicates()
region = dict(zip(reg["Comuna"].astype(str).str.zfill(5), reg["Nombre Region"]))
grupos = pd.read_csv(graficos / "grupos_2025.csv")
mae_grupo = {f"grupo_{g}": v for g, v in zip(grupos["grupo"], grupos["mae_bosque"])}
nombre_grupo = {"grupo_1": "comunas más chicas", "grupo_2": "comunas chicas a medianas",
                "grupo_3": "comunas medianas a grandes", "grupo_4": "comunas más grandes"}

a = alerta[alerta["codigo_comuna"] == codigo].sort_values("trimestre")
r = a[a["trimestre"].eq(4)].iloc[0]
grupo = r["grupo_tamano"]
e = mae_grupo[grupo]
nombre = r["comuna"]
nombre_region = region[codigo]
texto_region = nombre_region if nombre_region.startswith("Metropolitana") else f"de {nombre_region}"

# Gráfico: registrado hasta 2025 T3, pronóstico fuera de muestra 2025 T1 a T3 y el próximo trimestre con su margen
s = base[(base["codigo_comuna"] == codigo) & (base["ano"] >= 2020)].sort_values(["ano", "trimestre"]).reset_index(drop=True)
conocido = s.iloc[:-1]
i25 = s.index[s["ano"].eq(2025)].tolist()
fig, ax = plt.subplots(figsize=(9.6, 3.1))
ax.plot(conocido.index, conocido["victimas_mujeres_vif"], color=CARBON, lw=1.6, marker="o", ms=3.2)
ax.plot(i25[:3], a["prediccion"].iloc[:3], color=VIOLETA, lw=2, marker="o", ms=4)
p = r["prediccion"]
ax.errorbar([i25[3]], [p], yerr=[[min(e, p)], [e]], fmt="o", color=VIOLETA, ms=7, elinewidth=2, capsize=4, capthick=2)
ax.axvline(i25[3] - 0.5, color=GRIS_CLARO, lw=1.2)
ax.set_xticks([i for i in s.index if s.loc[i, "trimestre"] == 1], [str(x) for x in sorted(s["ano"].unique())])
ax.set_ylabel("Registros por trimestre", color=CARBON)
ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: n(v)))
fig.tight_layout()
fig.savefig(aqui / "figuras" / f"historia_{codigo}.svg")
fig.set_size_inches(5.4, 4.0)
ax.tick_params(labelsize=14)
ax.set_ylabel("Registros por trimestre", fontsize=14)
ax.set_xticks([i for i in s.index if s.loc[i, "trimestre"] == 1], ["’" + str(x)[2:] for x in sorted(s["ano"].unique())])
fig.tight_layout()
fig.savefig(aqui / "figuras" / f"historia_{codigo}_movil.svg")
plt.close(fig)

# Portada: la serie de la comuna en blanco, el pronóstico en magenta con su margen
fig, ax = plt.subplots(figsize=(6.2, 3.3))
ax.plot(conocido.index, conocido["victimas_mujeres_vif"], color="#FFFFFF", lw=3.2, solid_joinstyle="miter")
ax.plot([conocido.index[-1], i25[3]], [conocido["victimas_mujeres_vif"].iloc[-1], p], color="#FFFFFF", lw=2, ls=(0, (2, 2.5)), alpha=0.8)
ax.plot([i25[3], i25[3]], [max(p - e, 0), p + e], color="#B51E82", lw=5, solid_capstyle="butt")
ax.plot([i25[3]], [p], marker="s", ms=13, color="#B51E82", mec="#FFFFFF", mew=2.5)
for lado in ("left", "bottom", "top", "right"):
    ax.spines[lado].set_visible(False)
ax.set_xticks([conocido.index[0], i25[3]], ["2020", "2025 T4"])
ax.tick_params(axis="x", colors="#FFFFFF", length=0, labelsize=12, pad=8)
ax.set_yticks([])
fig.tight_layout()
fig.savefig(aqui / "figuras" / f"portada_{codigo}.svg", transparent=True)
plt.close(fig)

fila_alerta = ""
if r["alerta_modelo"]:
    fila_alerta = (
        '<dt class="naranja">Aumento alto</dt>'
        f"<dd>El pronóstico supera en {n(r['aumento_predicho'])} registros al mismo trimestre de 2024, más que los "
        f"{n(r['umbral_aumento'])} que marcan el 25 % de aumentos más altos en {nombre_grupo[grupo]}. "
        "La alerta acierta cerca de 4 de cada 10 veces, así que sirve para decidir qué revisar primero.</dd>"
    )

html = f"""<!doctype html>
<html lang="es-CL">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{nombre}: pronóstico de VIF registrada</title>
<link rel="stylesheet" href="estilo.css">
</head>
<body>
<header class="portada">
  <div class="ancho">
    <div class="barra"><span>Pronóstico comunal de VIF</span>
      <nav><a class="activo" href="#">Buscar comuna</a><a href="#">Cómo funciona</a></nav></div>
    <div class="contenido">
      <p class="rotulo">Comuna</p>
      <h1>{nombre}</h1>
      <span class="resaltado">{n(p)} mujeres registradas</span><br>
      <span class="resaltado">esperadas para 2025 T4</span>
    </div>
    <img class="serie" src="figuras/portada_{codigo}.svg" alt="Registros de la comuna desde 2020 y pronóstico del próximo trimestre">
    <div class="pie-portada">
      <div><p class="rotulo">Región</p><p>{nombre_region}</p></div>
      <div><p class="rotulo">Mujeres según el INE</p><p>{n(r['poblacion_femenina'])} en 2025</p></div>
      <div><p class="rotulo">Tamaño</p><p>{nombre_grupo[grupo].capitalize()}</p></div>
    </div>
  </div>
</header>

<main class="ancho">
  <section class="seccion">
    <h2>Con qué se compara</h2>
    <div class="cifras">
      <div><b>{n(r['victimas_mismo_trimestre_ano_anterior'])}</b><span>mismo trimestre de 2024</span></div>
      <div><b>{n(r['victimas_trimestre_anterior'])}</b><span>trimestre anterior, 2025 T3</span></div>
      <div><b>{signo(r['aumento_predicho'])}</b><span>diferencia frente a 2024 T4</span></div>
    </div>
  </section>

  <section class="seccion">
    <dl class="tabla-rotulos">
      <dt>Margen</dt><dd>En {nombre_grupo[grupo]} el modelo se equivoca en promedio {n(e, 1)} registros por trimestre.</dd>
      {fila_alerta}
      <dt>Alcance</dt><dd>Son registros administrativos, no toda la VIF que ocurre. El modelo no identifica personas ni explica causas, y suele sobrestimar el segundo trimestre de cada año.</dd>
    </dl>
  </section>

  <section class="seccion">
    <h2>Registros desde 2020</h2>
    <div class="leyenda"><span style="--c: var(--carbon)">Registrado</span><span style="--c: var(--violeta)">Pronóstico hecho sin conocer 2025</span></div>
    <picture class="figura"><source media="(max-width: 640px)" srcset="figuras/historia_{codigo}_movil.svg"><img src="figuras/historia_{codigo}.svg" alt=""></picture>
    <p class="fuente">Fuente: elaboración propia con datos de CEAD e INE. El último punto es 2025 T4 con su margen de error.</p>
  </section>

  <section class="seccion acciones">
    <a class="boton primario" href="#">Imprimir ficha</a><a class="boton secundario" href="#">Buscar otra comuna</a>
  </section>

  <footer><span>Grupo 7</span><span>Proyecto de Data Science, Universidad Diego Portales, 2026</span></footer>
</main>
</body>
</html>
"""
(aqui / salida).write_text(html, encoding="utf-8")
print("escrito", salida, nombre, n(p), "alerta" if r["alerta_modelo"] else "sin alerta")
