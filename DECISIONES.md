# Decisiones

| Fecha | Quién | Decisión | Por qué |
|---|---|---|---|
| 2026-11-28 | Dante | En los ejemplos del inicio, Quilicura se reemplaza por Quilpué (quedan Quilpué, Alto Hospicio y Zapallar). La demo y el video usan Quilpué | Con el pronóstico real de 2026 T1 ninguno de los tres ejemplos del mockup tiene aumento alto; Quilpué tiene el mayor (+36 frente a 2025 T1) |
| 2026-11-28 | Dante | Se mantiene 2026 T1 como trimestre pronosticado, con datos hasta 2025 T4 | El CEAD ya publicó 2026 T1, pero la especificación pide no agregarlo antes de la feria (anotado en IDEAS.md) |
| 2026-11-28 | Dante | La captura `captura-ficha.png` de cada versión archivada usa Quilpué en vez de Quilicura | Sigue la decisión anterior: Quilpué es la comuna de la demo y muestra el aviso de aumento alto |
| 2026-11-28 | Dante | Se agrega la página Resultados (`/resultados`, tercer enlace del menú) con las cifras y gráficos generales del afiche: datos, error medio, error según tamaño frente a repetir el año anterior, total del país 2025 con el +9,2 % del segundo trimestre, alertas (58 de 149) y tablas generales | Pedido del coordinador para conversar en la feria con lo mismo del afiche. Es una pantalla fuera de 04_pantallas.md, agregada antes del congelamiento del lunes 30. Todas las cifras salen de `resumen.json`; el pipeline las comprueba contra el afiche |
| 2026-11-28 | Dante | Cada ficha suma la sección "Las mujeres de la comuna": torta con los seis rangos de edad del INE para 2026, grupo de tamaño con sus cortes y el error del modelo en 2025 en la comuna y en su grupo. No sale en la ficha impresa | Para hablar de cada comuna en la feria. Se oculta al imprimir para que la ficha siga cabiendo en una hoja A4. La torta es SVG escrito a mano, sin dependencias nuevas |
