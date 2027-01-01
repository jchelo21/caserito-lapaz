# Caserito: La Paz (Prototipo 0.2.5 · Reto real)

Juego casual vertical en 3D hecho con Three.js y WebGL, ambientado en La Paz, Bolivia. Eres un joven emprendedor (Vale o Jhonny) que vende productos por chat y cruza la ciudad en teleférico, minibús o a pie para entregar sus pedidos dentro de la ventana que pide cada cliente, entre bloqueos, caseritas regateadoras y clientes que juran que «ya estoy llegando».

**Juega aquí:** [https://jchelo21.github.io/caserito-lapaz/](https://jchelo21.github.io/caserito-lapaz/)

![Caserito: La Paz — Vale y Jhonny frente al Illimani](og-preview.jpg)

## Qué incluye el Prototipo 0.2.5 (Capítulo 1)

- **Elección de protagonista:** juega como **Vale** o **Jhonny** (mismo punto de partida: Bs 150 y mochila con 6 productos).
- **3 días de juego:** el día empieza a las 08:30 y cierra a las 20:00. El reloj avanza cuando viajas, esperas o actúas.
- **Pedidos que llegan durante el día:** al empezar hay 2 ofertas. Las demás aparecen cuando avanza el reloj, con un aviso. Cada día se ofrecen 5 pedidos, más de los que se pueden hacer con calma, así que hay que elegir y rechazar algunos.
- **Ofertas que vencen:** una oferta sin respuesta desaparece después de un rato. Las normales duran 90 min, el fantasma 45 min y las urgentes 40 min.
- **Pedidos urgentes:** «¿Puedes en 30 min?». Tienen una ventana corta y pagan mejor, con propina de Bs 8 si llegas dentro de la ventana.
- **Ventanas de entrega:** cada pedido pide una franja, por ejemplo 15:00–15:30.
  - Si llegas antes, el cliente «todavía no sale». Puedes esperar hasta que abra la ventana (pasa el tiempo) o irte y volver después.
  - Si llegas dentro de la ventana, cobras y puedes recibir propina.
  - Si llegas tarde, entregas igual pero sin propina.
  - Si pasan más de 30 min después del cierre de la ventana, el cliente cancela, pierdes 0,5★ y el producto se queda en tu mochila.
- **Cierre de las 20:00:** los pedidos aceptados que no entregaste se cancelan (−0,4★ cada uno).
- **Gastos fijos:** cada noche pagas Bs 25 de alquiler del cuarto y comida. Si la caja queda negativa, le debes a Don Gonza: la deuda se muestra y se descuenta de lo que ganes después. Solo puedes reponer mercadería si tienes efectivo.
- **Meta del Capítulo 1:** terminar el Día 3 con patrimonio (caja + mercadería) de **Bs 540** o más y reputación de **2,0★** o más. Si al cerrar cualquier día la reputación baja de **1,5★**, pierdes antes («Nadie te quiere comprar…»).
- **Pantalla de derrota:** «Te toca volver a vender en la feria de tu tía», con **Reintentar el último día** (vuelve al inicio de ese día) y **Empezar el capítulo de nuevo**.
- **Mapa 3D de La Paz:** Tu Casa (Sopocachi), Estación Central, Correos, Mercado Camacho y San Miguel.
- **Minijuegos de viaje en 3D:**
  - **Mi Teleférico** (Bs 3 por línea): el más rápido y confiable, inmune a bloqueos. Un viaje directo toma 22 min; con transbordo hacia o desde San Miguel toma 35 min. Correos no tiene estación de teleférico.
  - **Minibús** (Bs 1,50): llega a todos los puntos, salvo el Día 2 de bloqueo.
  - **Caminar** (gratis): siempre está disponible, también entre San Miguel y el centro. La caminata larga a Zona Sur toma 70 min (el doble con granizada). Así, aunque no haya teleférico a Correos y el minibús esté bloqueado, siempre puedes llegar caminando.
- **Monedas en los viajes:** cada moneda recogida da **Bs 0,10**. La propina por tocar la bocina del minibús también da Bs 0,10. El dinero se muestra con coma decimal, por ejemplo **Bs 1,30**.
- **Paquetería de Correos:** lo que compras a Don Gonza queda «en camino» y está listo 60 minutos después en Correos. Ve a Correos y toca **Recoger encomienda**: hacer la fila toma 20 minutos y después los productos pasan a tu mochila. Las compras se juntan en una misma encomienda y cada compra llega 60 minutos después de pagarla; si solo una parte llegó, puedes recoger esa parte y dejar el resto para después. Las encomiendas no recogidas esperan hasta el día siguiente y su valor cuenta en tu patrimonio.
- **Evento de bloqueo:** el Día 2 hay bloqueos en el centro y los minibuses no circulan; combina teleférico + caminata para ganar el bono *Combo paceño*.
- **Clientes paceños:** la caserita regateadora, el fantasma del «¿sigue disponible?», el del billete de 200 sin cambio, el que cambia la ubicación a último momento y el atrasado.
- **Don Gonza (Mayorista), logros y autoguardado:** compra mercadería en la pestaña Mochila y recógela en Correos y retoma tu partida cuando quieras desde `localStorage`. Las partidas de 0.1.x se reinician porque no tienen ventanas ni pedidos por horario.
- **Esperar el próximo mensaje:** si todavía pueden llegar pedidos, puedes esperar 30 min (o hasta el siguiente mensaje) para que avance el reloj sin viajar.

## Historial de cambios

### 0.2.5
- Se corrigió el Mapa 3D: ahora puedes tocar las ubicaciones o sus nombres para abrir las opciones de viaje.

### 0.2.4
- En Pedidos, los pedidos entregados, cancelados, rechazados y vencidos ahora quedan en la sección desplegable «Completados», debajo de los pedidos activos.

### 0.2.3
- Nueva ilustración para el día en que se levanta el bloqueo: minibuses con sus letreros de ruta circulando por la Avenida Mariscal Santa Cruz.

### 0.2.2
- Se corrigió el Illimani en las ilustraciones de trancadera de la Zona Sur, tanto para Vale como para Jhonny: ahora es un macizo ancho y nevado con varias cumbres.

### 0.2.1
- Cada moneda de los minijuegos pasa de Bs 1 a **Bs 0,10**. La propina por tocar la bocina, que se cuenta junto con las monedas, también pasa a Bs 0,10.
- Al terminar un viaje se muestra cuántas monedas recogiste y cuánto dinero sumaron.
- El dinero se calcula en centavos y los centavos se muestran con dos decimales y coma.
- Las compras a Don Gonza se envían a la paquetería de Correos y hay que ir a recogerlas.
- Las partidas guardadas de 0.2.0 siguen funcionando y conservan el dinero y los productos que ya tenías. La meta de patrimonio sigue en Bs 540.

- Los avisos de bloqueo usan un lenguaje más natural, y las trancaderas muestran una calle y una ilustración según la ruta.

- La imagen de los minibuses detenidos frente a piedras ahora es una de las ilustraciones que anuncian el bloqueo, elegida al azar. El día en que se levanta el bloqueo usa su propia ilustración.

### 0.2.0 · Reto real
- Pedidos que llegan durante el día, pedidos urgentes, ventanas de entrega, gastos diarios y condiciones para ganar o perder el capítulo.
- Caminar siempre está disponible, también entre San Miguel y Correos.

## Eventos y clima

La hoja de transporte muestra el riesgo de cada opción antes de viajar. Los eventos y el clima se guardan con cada partida: salir y volver no vuelve a sortearlos.

| Evento | Cuándo ocurre | Efecto |
| --- | --- | --- |
| Trancadera | 25% de los viajes en minibús | Suma 15, 20, 25 o 30 minutos al viaje. La calle depende de la ruta: por ejemplo, la 6 de Agosto hacia la Zona Sur o El Prado en el centro. |
| Corte de energía | 4% de los viajes en teleférico | Te quedas detenido en el aire durante 10, 15 o 20 minutos. |
| Soleado | Día 1, algunos Días 2 y comienzo del Día 3 | Caminar toma el tiempo normal. |
| Lluvia | 50% de probabilidad en el Día 2 | Caminar toma un 40% más de tiempo. |
| Granizada | Día 3 desde las 09:00 | Caminar toma el doble de tiempo. Si llegas tarde caminando durante la granizada, pierdes 0,2 estrellas extra. La mercadería no se daña. |
| Bloqueo | Día 2 | Los minibuses no circulan; puedes usar teleférico o caminar. |

El clima actual y el pronóstico aparecen en la barra superior, en el mapa y en la hoja de transporte. El teleférico y el minibús no cambian su tiempo base por el clima. Con las ventanas de entrega, una trancadera, un corte o una caminata larga pueden hacerte llegar tarde, pero siempre queda al menos un medio para llegar a cualquier punto.

**Logros de esta versión:** «Puntualidad suiza» (5 entregas dentro de la ventana) y «Me salvé» (ganar el capítulo con menos de Bs 20 de margen sobre la meta). Siguen los logros de eventos: «Paciencia de trancadera», «Colgado en el aire» y «Ni la granizada me para».

Para probar los eventos, agrega `?evento=trancadera`, `?evento=corte` o `?evento=granizada` a la dirección del juego.

## Controles

- **Celular (vertical, un pulgar):** toca las tarjetas y pines del mapa; durante los viajes desliza el dedo o usa los botones grandes en pantalla (`◀`, `▶`, `▲/▼` o `📯 Bocina`).
- **Computadora:** clic con el ratón para menús y mapa; flechas o **WASD** para moverte en los viajes y **Espacio** para tocar la bocina del minibús.
- El botón de sonido en la barra superior activa o silencia los efectos de WebAudio.

## Ejecutar en local

Sirve esta carpeta con cualquier servidor web estático, por ejemplo:

```bash
python3 -m http.server 8000
```

Luego abre `http://localhost:8000` en un navegador con WebGL. Three.js r170 está incluido en `vendor/` y no requiere internet ni paso de compilación.

## Créditos

Hecho con Three.js y Grok Bot. Proyecto no oficial inspirado con cariño en La Paz, Bolivia.
