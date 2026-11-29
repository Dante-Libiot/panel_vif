"""Mockups del panel con datos reales de la prueba oficial (2025 T4).

Simula el panel visto a fines de 2025 T3: el "próximo trimestre" es 2025 T4.
El panel final mostrará 2026 T1 con el mismo diseño.

Uso: python3 armar_panel.py <carpeta_ENTREGA_3> <carpeta_datos_graficos>
"""
import sys
from pathlib import Path

import matplotlib
matplotlib.use("svg")
import matplotlib.pyplot as plt
import pandas as pd

entrega = Path(sys.argv[1])
graficos = Path(sys.argv[2])
aqui = Path(__file__).parent
figs = aqui / "figuras"
figs.mkdir(exist_ok=True)

MORADO, NARANJA, CARBON, GRIS, LINEA = "#6D28D9", "#E9822B", "#2D2930", "#6B6570", "#DED9E0"
plt.rcParams.update({"font.family": "Inter", "font.size": 13, "text.color": CARBON, "axes.edgecolor": GRIS,
                     "xtick.color": CARBON, "ytick.color": CARBON, "axes.spines.top": False,
                     "axes.spines.right": False, "svg.fonttype": "none"})


def n(x, d=0):
    s = f"{x:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def signo(x):
    return ("+" if x >= 0 else "−") + n(abs(x))


# Datos
base = pd.read_csv(entrega / "datos/entrada/base_modelamiento.csv", dtype={"codigo_comuna": str})
alerta = pd.read_csv(entrega / "resultados/alerta_2025.csv", dtype={"codigo_comuna": str})
regiones = pd.read_excel(entrega / "datos/entrada/poblacion_ine_comunas.xlsx", usecols=["Comuna", "Nombre Region"]).drop_duplicates()
regiones["codigo_comuna"] = regiones["Comuna"].astype(str).str.zfill(5)
region = dict(zip(regiones["codigo_comuna"], regiones["Nombre Region"]))
grupos = pd.read_csv(graficos / "grupos_2025.csv")
mae_grupo = {f"grupo_{g}": v for g, v in zip(grupos["grupo"], grupos["mae_bosque"])}
nombre_grupo = {"grupo_1": "comunas más chicas", "grupo_2": "comunas chicas a medianas",
                "grupo_3": "comunas medianas a grandes", "grupo_4": "comunas más grandes"}
prueba = pd.read_csv(graficos / "prueba_2025.csv")
mae = dict(zip(prueba["orden"], prueba["mae"]))

t4 = alerta[alerta["trimestre"].eq(4)].copy()
total_t4 = t4["prediccion"].sum()
alertas_t4 = int(t4["alerta_modelo"].sum())


def historia(codigo, archivo, ancho=9, alto=3.3):
    s = base[(base["codigo_comuna"] == codigo) & (base["ano"] >= 2020)].sort_values(["ano", "trimestre"]).reset_index(drop=True)
    a = alerta[alerta["codigo_comuna"] == codigo].sort_values("trimestre")
    grupo = a["grupo_tamano"].iloc[0]
    hasta_t3 = s[~((s["ano"] == 2025) & (s["trimestre"] == 4))]
    idx25 = s.index[s["ano"].eq(2025)].tolist()
    fig, ax = plt.subplots(figsize=(ancho, alto))
    ax.plot(hasta_t3.index, hasta_t3["victimas_mujeres_vif"], color=CARBON, lw=2, marker="o", ms=3.5)
    ax.plot(idx25[:3], a["prediccion"].iloc[:3], color=MORADO, lw=2, marker="o", ms=4)
    p4 = a["prediccion"].iloc[3]
    e = mae_grupo[grupo]
    ax.errorbar([idx25[3]], [p4], yerr=[[min(e, p4)], [e]], fmt="o", color=MORADO, ms=8, capsize=0, elinewidth=2)
    ax.axvline(idx25[3] - 0.5, color=LINEA, lw=1.5, ls=(0, (4, 3)))
    ax.set_xticks([i for i in s.index if s.loc[i, "trimestre"] == 1], [str(x) for x in sorted(s["ano"].unique())])
    ax.set_ylabel("Registros por trimestre")
    ax.grid(axis="y", color=LINEA, lw=0.8)
    ax.set_axisbelow(True)
    fig.tight_layout()
    fig.savefig(figs / archivo)
    plt.close(fig)


def fila(codigo):
    r = t4[t4["codigo_comuna"] == codigo].iloc[0]
    return r


def encabezado(activo=""):
    def a(t, ref):
        return f'<a href="#"{" class=activo" if activo == ref else ""}>{t}</a>'
    return f"""<header class="sitio"><div class="contenedor">
  <img src="figuras/logo.svg" alt=""><a class="marca" href="#">Pronóstico comunal de VIF</a>
  <nav>{a("Buscar comuna", "inicio")}{a("Cómo funciona", "como")}</nav>
</div></header>"""


PIE = """<footer class="pie-sitio"><div class="contenedor">Proyecto de Data Science, grupo 7, Universidad Diego Portales, 2026. Fuentes: CEAD e INE.</div></footer>"""
NOTA = '<div class="nota-mockup">Mockup con datos reales de la prueba oficial: el panel visto a fines de 2025 T3, pronosticando 2025 T4. La versión final muestra 2026 T1.</div>'


def pagina(titulo, cuerpo, movil=False, activo=""):
    clase = ' class="movil"' if movil else ""
    return f"""<!doctype html><html lang="es-CL"><head><meta charset="utf-8"><title>{titulo}</title>
<link rel="stylesheet" href="panel.css"></head><body{clase}>{NOTA}{encabezado(activo)}{cuerpo}{PIE}</body></html>"""


def ficha(codigo, archivo_fig, movil=False):
    r = fila(codigo)
    nombre = r["comuna"]
    grupo = r["grupo_tamano"]
    historia(codigo, archivo_fig, ancho=5.2 if movil else 9, alto=3.2 if movil else 3.3)
    aviso = ""
    if r["alerta_modelo"]:
        aviso = f"""<section style="margin-top:32px"><div class="alerta">
  <strong>Se espera un aumento alto</strong>
  <p>El pronóstico supera en {n(r['aumento_predicho'])} registros al mismo trimestre de 2024, más que los {n(r['umbral_aumento'])} que marcan el 25 % de aumentos más altos en {nombre_grupo[grupo]}. La alerta acierta cerca de 4 de cada 10 veces, así que sirve para decidir qué revisar primero y no como certeza.</p>
</div></section>"""
    columnas = "1fr" if movil else "1.3fr 1fr"
    cuerpo = f"""<main class="contenedor">
  <p class="migas">Inicio / {region[codigo]} / {nombre}</p>
  <h1 style="margin-top:8px">{nombre}</h1>
  <p class="secundario" style="margin-top:6px">Región {region[codigo]} · {n(r['poblacion_femenina'])} mujeres (INE 2025) · {nombre_grupo[grupo].capitalize()}</p>
  <section style="margin-top:36px;display:grid;grid-template-columns:{columnas};gap:40px;align-items:start">
    <div>
      <p class="secundario" style="font-weight:600;color:var(--carbon)">Pronóstico para 2025 T4</p>
      <div class="cifra" style="margin-top:6px">{n(r['prediccion'])}</div>
      <p class="cifra-texto">mujeres registradas como víctimas de VIF</p>
      <p class="margen">En {nombre_grupo[grupo]} el modelo se equivoca en promedio {n(mae_grupo[grupo], 1)} registros por trimestre.</p>
    </div>
    <dl class="dato">
      <dt>Mismo trimestre de 2024</dt><dd>{n(r['victimas_mismo_trimestre_ano_anterior'])}</dd>
      <dt>Trimestre anterior, 2025 T3</dt><dd>{n(r['victimas_trimestre_anterior'])}</dd>
      <dt>Diferencia esperada frente a 2024 T4</dt><dd>{signo(r['aumento_predicho'])}</dd>
    </dl>
  </section>
  {aviso}
  <section>
    <h2>Registros y pronóstico desde 2020</h2>
    <p class="secundario">Negro: registrado. Morado: lo que el modelo pronosticó para 2025 sin conocer ese año. El punto final es 2025 T4 con su margen.</p>
    <div class="figura" style="margin-top:12px;max-width:900px"><img src="figuras/{archivo_fig}" alt=""></div>
    <p style="margin-top:8px"><a href="#">Ver como tabla</a></p>
  </section>
  <section style="display:flex;gap:16px;flex-wrap:wrap">
    <a class="boton primario" href="#">Imprimir ficha</a><a class="boton secundario" href="#">Buscar otra comuna</a>
  </section>
  <p class="secundario" style="margin-top:24px">Son registros administrativos, no toda la VIF que ocurre. El modelo no identifica personas ni explica causas, y suele sobrestimar el segundo trimestre de cada año.</p>
</main>"""
    return pagina(f"{nombre}: pronóstico", cuerpo, movil=movil, activo="inicio")


def inicio():
    cuerpo = f"""<main class="contenedor">
  <section style="margin-top:64px">
    <h1 style="max-width:22ch">Cuántas mujeres se registrarán como víctimas de VIF en tu comuna el próximo trimestre</h1>
    <p style="margin-top:16px;font-size:20px">Un pronóstico por comuna para planificar atención y presupuesto antes de que empiece el trimestre.</p>
    <div class="buscador" style="margin-top:32px"><label>Busca tu comuna</label><div class="campo">Ej.: Puente Alto</div></div>
    <p class="ejemplos">Prueba con: <a href="#">Quilicura</a> · <a href="#">Alto Hospicio</a> · <a href="#">Zapallar</a></p>
  </section>
  <section style="display:grid;grid-template-columns:1fr 1fr;gap:48px;border-top:1px solid var(--linea);padding-top:40px">
    <div><div class="cifra" style="font-size:56px">{n(total_t4)}</div><p class="cifra-texto">mujeres registradas esperadas en todo Chile en 2025 T4</p></div>
    <div><div class="cifra" style="font-size:56px;color:var(--naranja-texto)">{alertas_t4}</div><p class="cifra-texto">comunas con alerta de aumento alto en 2025 T4</p></div>
  </section>
  <section style="display:grid;grid-template-columns:1fr 1fr;gap:48px">
    <div>
      <h2>Qué tan bien funciona</h2>
      <p>En 2025, sin haber visto ese año, el modelo se equivocó en promedio {n(mae[3], 2)} registros por comuna y trimestre, contra {n(mae[1], 2)} de repetir lo del año anterior.</p>
      <p><a href="#">Cómo lo validamos</a></p>
    </div>
    <div class="figura"><img src="figuras/mae_2025.svg" alt=""></div>
  </section>
  <section>
    <h2>Lo que este pronóstico no es</h2>
    <ul style="padding-left:22px;max-width:68ch">
      <li>Son registros administrativos, no toda la VIF que ocurre.</li>
      <li>No identifica personas ni explica por qué cambian los registros.</li>
      <li>Tiene un error que depende del tamaño de la comuna, y cada ficha lo dice.</li>
    </ul>
  </section>
</main>"""
    return pagina("Pronóstico comunal de VIF", cuerpo, activo="inicio")


def como_funciona():
    anos = {"2022": 10.32, "2023": 9.23, "2024": 9.54, "2025": mae[3]}
    filas_d = [("Validación 1", ["ent", "ent", "val", "", "", ""]), ("Validación 2", ["ent", "ent", "ent", "val", "", ""]),
               ("Validación 3", ["ent", "ent", "ent", "ent", "val", ""]), ("Prueba final", ["ent", "ent", "ent", "ent", "ent", "pru"])]
    celdas = "<span></span>" + "".join(f'<span class="anio">{a}</span>' for a in range(2020, 2026))
    for rot, tipos in filas_d:
        celdas += f'<span class="rotulo">{rot}</span>' + "".join(f'<span class="c {t}"></span>' if t else "<span></span>" for t in tipos)
    tabla_g = "".join(
        f"<tr><td>{nombre_grupo[f'grupo_{g}'].capitalize()}</td><td class=n>{n(m, 2)}</td><td class=n>{n(r, 0)} %</td></tr>"
        for g, m, r in zip(grupos["grupo"], grupos["mae_bosque"], grupos["relativo_bosque"]))
    cuerpo = f"""<main class="contenedor">
  <section style="margin-top:56px"><h1>Cómo funciona</h1></section>
  <section style="margin-top:32px"><h2>Qué pronostica</h2><p>Cuántas mujeres van a quedar registradas como víctimas de VIF en cada comuna durante el trimestre siguiente, para que la municipalidad planifique atención y presupuesto con ese número.</p></section>
  <section><h2>De dónde salen los datos</h2><p>Registros del CEAD por comuna y trimestre entre 2019 y 2025, y proyecciones de población femenina por edad del INE. Son 346 comunas y 28 trimestres.</p></section>
  <section><h2>Qué mira el modelo</h2><p>Lo registrado el trimestre anterior, lo registrado el mismo trimestre del año anterior, la población femenina, cómo se reparte por edad y qué trimestre del año es. Nada más.</p></section>
  <section style="display:grid;grid-template-columns:1fr 1fr;gap:48px;align-items:start">
    <div><h2>Cómo lo probamos</h2><p>Siempre se entrena con años anteriores y se prueba con el siguiente. 2025 se guardó y se usó una sola vez al final.</p>
      <table style="margin-top:20px;max-width:420px"><tr><th>Año evaluado</th><th class=n>Error medio</th></tr>
      {"".join(f"<tr><td>{a}</td><td class=n>{n(v, 2)}</td></tr>" for a, v in anos.items())}</table></div>
    <div style="padding-top:44px"><div class="linea">{celdas}</div>
      <p class="secundario" style="margin-top:10px">Lila: entrena. Morado: valida, para elegir el modelo. Naranja: prueba final.</p></div>
  </section>
  <section><h2>Qué tan bien funciona según el tamaño</h2>
    <table style="max-width:620px"><tr><th>Grupo</th><th class=n>Error medio 2025</th><th class=n>Como % de lo registrado</th></tr>{tabla_g}</table></section>
  <section><h2>Lo que no puede hacer</h2><p>No cubre la VIF que no se registra, no identifica personas, no explica causas, pronostica un solo trimestre hacia adelante y sobreestima el segundo trimestre de cada año.</p></section>
</main>"""
    return pagina("Cómo funciona", cuerpo, activo="como")


def tabla_primero():
    t = t4.copy()
    t["region"] = t["codigo_comuna"].map(region)
    t = t.sort_values(["alerta_modelo", "aumento_predicho"], ascending=[False, False]).head(16)
    filas = "".join(
        f"<tr{' class=con-alerta' if r.alerta_modelo else ''}><td><a href='#'>{r.comuna}</a></td><td>{r.region}</td>"
        f"<td>{nombre_grupo[r.grupo_tamano].capitalize()}</td><td class=n>{n(r.victimas_mismo_trimestre_ano_anterior)}</td>"
        f"<td class=n><b>{n(r.prediccion)}</b></td><td class=n>{signo(r.aumento_predicho)}</td>"
        f"<td>{'Alerta' if r.alerta_modelo else ''}</td></tr>" for r in t.itertuples())
    cuerpo = f"""<main class="contenedor">
  <section style="margin-top:48px"><h1>Pronóstico por comuna, 2025 T4</h1>
  <p style="margin-top:10px">Ordenado para decidir qué comunas revisar primero. No es un ranking de comunas más violentas.</p></section>
  <section style="margin-top:28px;display:flex;gap:16px;align-items:end;flex-wrap:wrap">
    <div class="buscador"><label>Buscar</label><div class="campo" style="width:320px">Comuna</div></div>
    <div class="buscador"><label>Región</label><div class="campo" style="width:280px">Todas</div></div>
    <div class="buscador"><label>Tamaño</label><div class="campo" style="width:240px">Todos</div></div>
  </section>
  <section style="margin-top:24px">
  <table><tr><th>Comuna</th><th>Región</th><th>Tamaño</th><th class=n>2024 T4</th><th class=n>Pronóstico<br>2025 T4</th><th class=n>Diferencia</th><th></th></tr>{filas}</table>
  <p class="secundario" style="margin-top:10px">Primeras 16 de 346 filas. {alertas_t4} comunas con alerta.</p></section>
</main>"""
    return pagina("Tabla", cuerpo, activo="inicio")


def una_pregunta(codigo):
    r = fila(codigo)
    cuerpo = f"""<main class="contenedor">
  <section style="margin-top:40px">
    <div class="buscador"><label style="font-size:22px">¿Cuál es tu comuna?</label><div class="campo" style="color:var(--carbon)">{r['comuna']}</div></div>
  </section>
  <section style="margin-top:36px">
    <p style="font-size:22px;line-height:1.45">En 2025 T4 se esperan <b style="color:var(--morado)">{n(r['prediccion'])}</b> mujeres registradas como víctimas de VIF en {r['comuna']}, {signo(r['aumento_predicho'])} frente al mismo trimestre de 2024.</p>
    <p style="margin-top:14px">En comunas de su tamaño el modelo se equivoca en promedio {n(mae_grupo[r['grupo_tamano']], 1)} registros.</p>
    <p class="secundario" style="margin-top:14px">Son registros administrativos, no toda la VIF que ocurre. <a href="#">Cómo funciona</a></p>
  </section>
</main>"""
    return pagina("Una pregunta", cuerpo, movil=True)


salidas = {
    "panel_1_inicio.html": inicio(),
    "panel_1_ficha_alerta.html": ficha("13125", "historia_quilicura.svg"),
    "panel_1_ficha_movil.html": ficha("01107", "historia_alto_hospicio_movil.svg", movil=True),
    "panel_1_como_funciona.html": como_funciona(),
    "panel_2_tabla.html": tabla_primero(),
    "panel_3_una_pregunta_movil.html": una_pregunta("01107"),
}
for nombre, html in salidas.items():
    (aqui / nombre).write_text(html, encoding="utf-8")
    print("escrito", nombre)
print("total T4", round(total_t4), "alertas T4", alertas_t4)
