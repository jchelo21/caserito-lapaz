# Caserito: La Paz (Prototipo 0.1)

Juego casual vertical en 3D hecho con Three.js y WebGL, ambientado en La Paz, Bolivia. Eres un joven emprendedor (Vale o Jhonny) que vende productos por chat y cruza la ciudad en teleférico, minibús o a pie para entregar sus pedidos a tiempo, entre bloqueos, caseritas regateadoras y clientes que juran que «ya estoy llegando».

**Juega aquí:** [https://jchelo21.github.io/caserito-lapaz/](https://jchelo21.github.io/caserito-lapaz/)

![Caserito: La Paz — Vale y Jhonny frente al Illimani](og-preview.jpg)

## Qué incluye el Prototipo 0.1 (Capítulo 1)

- **Elección de protagonista:** juega como **Vale** o **Jhonny** (mismo punto de partida: Bs 150 y mochila con 6 productos).
- **3 días de juego y 8 pedidos:** con reloj por turnos (solo avanza cuando viajas o actúas) y franjas horarias.
- **Mapa 3D de La Paz:** Tu Casa (Sopocachi), Estación Central, Correos, Mercado Camacho y San Miguel, con el Illimani de fondo y cabinas de teleférico en movimiento.
- **Minijuegos de viaje en 3D:**
  - **Mi Teleférico** (Bs 3 por línea): rápido, panorámico e inmune a bloqueos; muévete entre 3 carriles y 2 alturas.
  - **Minibús** (Bs 1,50): llega a todos los puntos; esquiva autos y toca la bocina ante peatones.
  - **Caminar** (gratis): ideal para tramos cortos y para completar el último tramo a Correos en días de bloqueo.
- **Evento de bloqueo:** el Día 2 los minibuses quedan bloqueados en la Mariscal Santa Cruz frente a Correos; combina teleférico + caminata para ganar el bono *Combo paceño*.
- **Clientes paceños:** la caserita regateadora, el fantasma del «¿sigue disponible?», el del billete de 200 sin cambio, el que cambia la ubicación a último momento y el atrasado.
- **Don Gonza (Mayorista), logros y autoguardado:** compra mercadería en la pestaña Mochila y retoma tu partida cuando quieras desde `localStorage`.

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
