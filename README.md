# Caserito: La Paz (Prototipo 0.1.1)

Juego casual vertical en 3D hecho con Three.js y WebGL, ambientado en La Paz, Bolivia. Eres un joven emprendedor (Vale o Jhonny) que vende productos por chat y cruza la ciudad en teleférico, minibús o a pie para entregar sus pedidos a tiempo, entre bloqueos, caseritas regateadoras y clientes que juran que «ya estoy llegando».

**Juega aquí:** [https://jchelo21.github.io/caserito-lapaz/](https://jchelo21.github.io/caserito-lapaz/)

![Caserito: La Paz — Vale y Jhonny frente al Illimani](og-preview.jpg)

## Qué incluye el Prototipo 0.1.1 (Capítulo 1)

- **Elección de protagonista:** juega como **Vale** o **Jhonny** (mismo punto de partida: Bs 150 y mochila con 6 productos).
- **3 días de juego y 8 pedidos:** con reloj por turnos (solo avanza cuando viajas o actúas) y franjas horarias.
- **Mapa 3D de La Paz:** Tu Casa (Sopocachi), Estación Central, Correos, Mercado Camacho y San Miguel, con el Illimani de fondo y cabinas de teleférico en movimiento.
- **Minijuegos de viaje en 3D:**
  - **Mi Teleférico** (Bs 3 por línea): el más rápido y confiable, inmune a bloqueos. Un viaje directo toma 22 min (17 de recorrido + 5 de espera); con transbordo hacia o desde San Miguel toma 35 min (25 de recorrido + 10 de transbordo); muévete entre 3 carriles y 2 alturas.
  - **Minibús** (Bs 1,50): llega a todos los puntos; esquiva autos y toca la bocina ante peatones.
  - **Caminar** (gratis): ideal para tramos cortos y para completar el último tramo a Correos en días de bloqueo.
- **Evento de bloqueo:** el Día 2 los minibuses quedan bloqueados en la Mariscal Santa Cruz frente a Correos; combina teleférico + caminata para ganar el bono *Combo paceño*.
- **Clientes paceños:** la caserita regateadora, el fantasma del «¿sigue disponible?», el del billete de 200 sin cambio, el que cambia la ubicación a último momento y el atrasado.
- **Don Gonza (Mayorista), logros y autoguardado:** compra mercadería en la pestaña Mochila y retoma tu partida cuando quieras desde `localStorage`.

## Eventos y clima

La hoja de transporte muestra el riesgo de cada opción antes de viajar. Los eventos y el clima se guardan con cada partida: salir y volver no vuelve a sortearlos.

| Evento | Cuándo ocurre | Efecto |
| --- | --- | --- |
| Trancadera | 25% de los viajes en minibús | Suma 15, 20, 25 o 30 minutos al viaje. |
| Corte de energía | 4% de los viajes en teleférico | Te quedas detenido en el aire durante 10, 15 o 20 minutos. |
| Soleado | Día 1, algunos Días 2 y comienzo del Día 3 | Caminar toma el tiempo normal. |
| Lluvia | 50% de probabilidad en el Día 2 | Caminar toma un 40% más de tiempo. |
| Granizada | Día 3 desde las 09:00 | Caminar toma el doble de tiempo. Si llegas tarde caminando durante la granizada, pierdes la propina y 0,2 estrellas, pero puedes completar la entrega. La mercadería no se daña. |
| Bloqueo | Día 2 | Los minibuses no circulan; puedes usar teleférico o caminar. |

El clima actual y el pronóstico aparecen en la barra superior, en el mapa y en la hoja de transporte. El teleférico y el minibús no cambian su tiempo base por el clima.

Los horarios de entrega dan margen para completar los 8 pedidos incluso con mala suerte. Los choques del minijuego suman 3 minutos cada uno, hasta un máximo de 15 minutos por viaje.

**Nuevos logros:** «Paciencia de trancadera» (sobrevivir a 2 trancaderas), «Colgado en el aire» (sufrir un corte de energía) y «Ni la granizada me para» (entregar un pedido después de caminar bajo la granizada). Las partidas guardadas de la versión 0.1 siguen funcionando.

Para probar los eventos, agrega `?evento=trancadera`, `?evento=corte` o `?evento=granizada` a la dirección del juego, por ejemplo `http://localhost:8000/?evento=trancadera`. Cada parámetro fuerza ese evento en los viajes del transporte correspondiente.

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
