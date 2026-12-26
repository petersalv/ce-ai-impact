# Amenaza tecnológica por profesión · 2027

Versión 4.1 · Fuentes revisadas el 17 de diciembre de 2026

## Qué mide el índice

El índice resume hasta dónde podría llegar la IA generativa, incluidos agentes de software, en las tareas de una profesión. Solo aborda tecnología. Una cifra de 70 puntos no equivale a un 70 % de trabajo sustituible ni a la probabilidad de que desaparezca el puesto. El índice no añade capacidad robótica. Las funciones físicas permanecen en la lista de tareas del puesto. La referencia de partida combina evidencia de distintas fechas y no es una medición directa de capacidad en diciembre de 2026.

## Cálculo en tres componentes

- **Capacidad técnica · 45 puntos.** La media de tareas de la OIT aporta 30 y la aplicabilidad de Microsoft 15. Ambas aproximan la capacidad técnica sin verificar la calidad de todos los entregables profesionales.
- **Cobertura · 35 puntos.** Proporción de tareas de la OIT con al menos 50 puntos sobre 100. Por ejemplo, 6 de 10 tareas aportan 21 puntos. Contamos tareas con igual peso porque no disponemos de duraciones homogéneas y representativas. El umbral es una decisión del modelo. Los gradientes de la OIT se calculan de otra manera.
- **Autonomía · 20 puntos.** La media de autonomía estimada por Anthropic en octubre de 2026 va de 1 a 5. Se resta 1 y se multiplica por 25 para convertirla a 0–100. Solo refleja las interacciones observadas. No mide la capacidad de gestionar un puesto completo sin supervisión.

Con las señales en escala 0–100, el índice es 0,30 × media OIT + 0,15 × Microsoft + 0,35 × cobertura + 0,20 × autonomía. La base institucional representa 65 puntos y los laboratorios hasta 35. El 25 % previsto para consultoras se devuelve a la OIT por falta de una métrica de amenaza comparable por puesto. Los ejemplos de consultoras quedan como contexto. Se han excluido las señales sobre plantillas y funciones empresariales.

Cuando falta la autonomía, sus 20 puntos pasan a la media de la OIT. Si también falta Microsoft, la media aporta 65 y la cobertura 35. Esto mantiene una escala común sin confundir ausencia de datos con autonomía cero. Puede elevar o reducir la puntuación y aumenta la dependencia de una fuente. La columna de capacidad refleja la media ponderada de las señales de capacidad disponibles. En cada ficha se muestra la aportación final por fuente.

La media OIT y su cobertura resumen aspectos distintos de la misma lista de tareas. Están correlacionadas. Los pesos 45/35/20, el reparto interno y los cinco grados son decisiones analíticas sin calibración predictiva. No se asigna un número prefijado de profesiones a cada grado.

## Cómo interpretar las categorías

- Residual · desde 0 hasta menos de 20. Alcance limitado en el conjunto de funciones.
- Baja · desde 20 hasta menos de 40. Exposición de una parte acotada del trabajo.
- Moderada · desde 40 hasta menos de 60. Varias funciones pueden transformarse.
- Alta · desde 60 hasta menos de 80. Alcance técnico amplio sobre las tareas.
- Crítica · desde 80 hasta 100. Convergencia de puntuaciones especialmente elevadas.

Se usa la puntuación sin redondear. Un perfil con tareas críticas poco expuestas puede seguir requiriendo trabajo humano aunque el índice agregado sea alto. La clasificación resume la categoría y puede ocultar diferencias entre especialidades.

## De la referencia de partida a 2027

Se ensayan tres cambios relativos de la capacidad, 0 %, +7,5 % y +15 %. El [informe de diciembre de 2026 de Anthropic, figura 5](https://www.anthropic.com/research/economic-index-december-2026-report) recoge un panel sin ponderar de unas 650 personas. En octubre estimaron que la IA podía ejecutar autónomamente un 44,2 % de sus tareas. En abril habían anticipado 50,8 % para abril de 2027. La razón 50,8 / 44,2 − 1 ronda el 15 %. Usamos esa magnitud solo para dimensionar el ensayo alto y la mitad para el central. Extrapolar esas percepciones a las puntuaciones de tareas es una hipótesis propia. No es un pronóstico del laboratorio, una estimación para toda la UE ni una tasa anual observada.

Se multiplica cada puntuación OIT y el valor equivalente de Microsoft por 1 + avance/100 con tope en 100 puntos. Se vuelve a contar la cobertura con las nuevas puntuaciones. Se conserva la autonomía de octubre para evitar aplicar un segundo avance a esa dimensión. La hipótesis de avance es común y la composición de tareas produce diferencias entre perfiles. Una tarea cercana al umbral puede cambiar bruscamente el resultado, sobre todo con pocas tareas. La sensibilidad recalcula cada índice con el umbral elegido menos y más cinco puntos. Es un contraste de estabilidad, sin interpretación probabilística.

## Fuentes, cruces y cobertura

La [OIT y NASK, documento 140, tabla de gradientes y anexo](https://www.ilo.org/sites/default/files/2025-05/WP140_web.pdf#page=41) y el [repositorio de sus autores](https://github.com/pgmyrek/2025_GenAI_scores_ISCO08) aportan 3.265 tareas para 427 ocupaciones CIUO. Hay 3.219 puntuaciones predichas y 46 reconciliadas. Se conserva el gradiente de la OIT por separado. Los 13 perfiles de G4 y los 38 de G3 se pueden filtrar aunque su grado en este índice difiera.

[Microsoft Research](https://www.microsoft.com/en-us/research/publication/working-with-ai-measuring-the-occupational-implications-of-generative-ai/) y sus [tablas originales](https://github.com/microsoft/working-with-ai) miden aplicabilidad con conversaciones de Copilot de 2024. Se ordenan las medianas de cada CIUO y se asigna el cuantil equivalente de las medias OIT de las 359 categorías comunes. Los empates usan posición media e interpolación lineal. Se conserva el orden y se pierde la distancia original. Esta escala permanece fija al desactivar cruces cercanos.

El [Anthropic Economic Index, publicación de diciembre de 2026](https://huggingface.co/datasets/Anthropic/EconomicIndex/tree/main/v1.0) y su [diccionario de variables](https://huggingface.co/datasets/Anthropic/EconomicIndex/blob/main/v1.0/README.md) publican ai_autonomy_mean. Se usan filas globales SOC de nivel 0, sin atribuirles representatividad europea. Se seleccionan abril, julio y octubre de 2026. Solo octubre entra en el índice. Para cada canal y mes se calcula primero la mediana de las especialidades por SOC de seis dígitos y luego la mediana de los SOC por CIUO. Se promedian a partes iguales chat y Cowork como un canal y la API como otro, usando los disponibles. La escasez de registros o las reglas de privacidad pueden dejar celdas vacías. Los datos no permiten separar perfectamente las conversaciones de trabajo ni el uso de agentes. Datos de Anthropic bajo CC BY, con selección y agregación propias.

La [revisión de Anthropic del 15 de diciembre](https://huggingface.co/datasets/Anthropic/EconomicIndex/blob/main/labor_market_impacts/README.md) actualiza la correspondencia entre versiones de O*NET. Se compararon las 756 ocupaciones SOC y cambiaron 91 valores. La interfaz y los CSV conservan marzo y muestran diciembre como contraste principal. Ambas versiones miden uso de agosto y noviembre de 2025. En correspondencias múltiples se usa la mediana. Se verificaron los originales de autonomía contra la edición del 16 de diciembre, sin variaciones.

El [estudio de exposición observada de Anthropic](https://www.anthropic.com/research/labor-market-impacts) es un contraste distinto con ponderaciones por tiempo y uso. No se vuelve a sumar al índice. [GDPval de OpenAI](https://openai.com/index/gdpval/) evalúa tareas profesionales de 44 ocupaciones. El alcance y las unidades no son uniformes para la CIUO completa. Se conservan las notas de [OpenAI para la UE](https://cdn.openai.com/pdf/the-ai-jobs-transition-framework-for-the-eu.pdf#page=11) en las especialidades concretas, sin trasladarlas a toda la categoría.

El [cruce O*NET a ESCO](https://esco.ec.europa.eu/en/use-esco/other-crosswalks) utiliza ESCO 1.1.0. Se conservan 273 cruces exactos en origen y 86 aproximados tras la revisión de 2514. Una equivalencia exacta de una especialidad no garantiza que represente a toda la categoría. Por defecto se priorizan equivalencias exactas y se usan cercanas si faltan. Para 2514 se sustituye la referencia exclusiva a programadores de máquinas de control numérico 51-9162 por una aproximación manual a Computer Programmers 15-1251. La especialidad 2514.4 usa 51-9162 en la parte de laboratorios, conservando las tareas del grupo. La revisión de 2514 no garantiza que el resto de los cruces carezca de ambigüedades. Se muestran los códigos y se pueden desactivar los cruces cercanos.

El [catálogo ESCO 1.2.1](https://esco.ec.europa.eu/en/classification/occupation) permite buscar 3.039 especialidades. Todas conservan las tareas del grupo. Para 473 especialidades se ajustan las referencias de laboratorio según la equivalencia específica. Seis códigos civiles sin tareas (1439, 3139, 3435, 5249, 7319 y 8189) reciben medias simples de las métricas de los perfiles directos del grupo de tres dígitos. Los tres códigos militares quedan sin puntuación. Solo se cuentan los 427 perfiles directos, una vez cada uno. No se ponderan por personas ni por etiquetas ESCO.

## Cómo se ajustan las especialidades

Se enlaza la URI de cada especialidad ESCO 1.2.1 con la [tabla oficial de correspondencias de la Comisión Europea](https://esco.ec.europa.eu/en/use-esco/other-crosswalks). Se exige un único código O*NET con relación exactMatch, tareas propias del grupo CIUO y presencia de su SOC de seis dígitos en Microsoft y en el fichero de exposición de Anthropic. Para autonomía se consulta el código completo, incluidos sus dos decimales. Si falta esta señal, se conserva la regla de reserva a la OIT. La aplicabilidad de Microsoft se interpola entre las puntuaciones de los 359 grupos de referencia sin alterar el escalado del catálogo, asignando los extremos disponibles si queda fuera del intervalo. Pueden coincidir la puntuación del grupo y la de la especialidad. En las demás especialidades se utiliza la referencia superior según su disponibilidad.

El índice ajustado sigue siendo parcial. O*NET describe [Graphic Designers, 27-1024.00](https://www.onetonline.org/link/summary/27-1024.00) y su cruce exacto es ESCO 2166.9. Se conserva la lista de diez tareas CIUO 2166, que incluye animación y contenidos multimedia. La autonomía y la aplicabilidad se ajustan a diseño gráfico. El índice del grupo no se reescribe con el de una especialidad. Cada fila ESCO exportada muestra el grupo y su puntuación para poder comparar.

## Reparto hipotético de la jornada

Se agrupan las tareas según su puntuación original OIT, con una frontera fija de 50 puntos antes de aplicar el avance. Cuando hay tareas a ambos lados, se ensaya que el bloque superior represente el 40 %, el 60 % o el 80 % del tiempo total. El tiempo se distribuye por igual dentro de cada bloque. Se calcula la media OIT ponderada y la suma del peso de las tareas que alcanzan el umbral activo en cada escenario. Se mantienen los datos de laboratorio y sus pesos. Si la fracción asignada al bloque superior es igual a su fracción de tareas, se recupera el cálculo uniforme. La prueba es independiente del índice principal y no modifica las exportaciones del catálogo. La frontera de amenaza alta se calcula por interpolación lineal entre los resultados con 0 % y 100 % del tiempo en ese bloque, cuando existe cruce ascendente.

## Comparación de los dos casos

El ejemplo del estudio de tres personas asigna las tres al mismo perfil ESCO 2166.9. Para el restaurante de diez personas se ponderan las puntuaciones CIUO por las proporciones estimadas de la matriz de composición nacional de 2024, NACE I5610, España, empresas de 10 a 19, patrón de establecimientos de Austria, Polonia y Eslovaquia y referencia externa habilitada. Se excluye la pequeña fracción sin CIUO identificable y se renormalizan las demás. El conjunto de actividades incluye otros formatos de restauración. Sin una plantilla real ni una estimación municipal, este resultado solo aproxima el ejemplo de Madrid. No se asignan perfiles ESCO cuando la matriz solo permite identificar el grupo. El promedio por persona es una descripción de la composición profesional de cada caso.

## Evaluaciones de capacidad de 2026

Se contrastaron las funciones descritas con evaluaciones independientes. Las fichas relacionadas incluyen enlaces, resultados y límites. No existe una conversión validada de aciertos por proyecto o calidad de un documento a puntos de exposición ocupacional. Por ello, estos contrastes tienen peso cero. Se conservan las puntuaciones de la versión 4.1.

- [Graphic-Design-Bench](https://arxiv.org/abs/2604.04192) evalúa tareas gráficas en cinco ámbitos. Es una prepublicación. Se muestra en 2166 y 2166.9.
- [METR](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) recoge resultados de [MirrorCode](https://epoch.ai/MirrorCode) para programas comprobables mediante pruebas. Se muestra en 2512, 2512.4, 2514 y 2514.2. La [auditoría de OpenAI](https://openai.com/index/separating-signal-from-noise-coding-evaluations/) señala problemas con SWE-Bench Pro, por lo que se descartó esa referencia.
- [WMT26](https://aclanthology.org/2026.wmt-main.48/) compara sistemas en traducción de documentos. Se muestra en 2643, 2643.6 y 2643.6.1 con alcance limitado a traducción escrita.

El fichero contrastes_2026.json documenta la selección editorial y las correspondencias. La publicación y las pruebas comprueban que los enlaces se muestran en las fichas seleccionadas.

## Reproducción

Los CSV completos incluyen tres filas por código. Amenaza_alta_2027.csv recoge solo los perfiles directos desde 60 puntos en el escenario central. Importar como UTF-8 con separador punto y coma, coma decimal y códigos como texto. Las hojas se refieren a los valores predeterminados. La descarga del panel incorpora los filtros y los supuestos activos. Los campos vacíos significan dato ausente o inaplicable.

Desde la carpeta del proyecto, ejecutar «python -B Perfiles2027/evidencia.py», «node Perfiles2027/publicar.cjs» y «node Perfiles2027/verificar.cjs». El catálogo original datos.json se conserva. El archivo evidencia.json incorpora los cruces revisados y las huellas de las fuentes. Los extractos de Anthropic están en fuentes. Para obtenerlos si faltan, ejecutar «python -B Perfiles2027/obtener_amenaza.py». El histórico se consulta en historico_4_0.
