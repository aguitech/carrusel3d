# 🎠 Carrusel 3D

Carrusel 3D interactivo multinivel con A-Frame. Drag para rotar, scroll para cambiar de nivel, snap-inercia a los items.

## Demo

https://aguitech.github.io/carrusel3d/

## Características

- 🎯 **3 niveles** apilados verticalmente (anillos de imágenes)
- 🖼️ **35 items por nivel** (210 totales en el carrusel)
- 🖱️ **Drag horizontal** para rotar el carrusel
- 📜 **Scroll vertical** para cambiar de nivel (con snap)
- 💫 **Inercia** al soltar el drag
- 🎨 **Iluminación y partículas** por nivel
- 📱 **Mobile-friendly** (touch + scroll nativos)
- 🥽 **VR ready** (botón de entrada)

## Controles

| Acción | Efecto |
|---|---|
| Drag horizontal | Rotar carrusel |
| Scroll vertical | Cambiar de nivel |
| Tap en item | (próximamente) |

## Stack

- [A-Frame 1.5.0](https://aframe.io/) — WebVR framework
- HTML/CSS/JS vanilla, todo inline en `index.html`
- 49 imágenes JPG en `imgs300/`

## Créditos

Clonado y desplegado desde [sdm-robotics.com/3d/carrusel/movil.html](https://sdm-robotics.com/3d/carrusel/movil.html).
Mecánica y código base: © SDM Robotics.
Deploy, repo y mantenimiento: aguitech.

## Deploy

GitHub Pages via Actions (`.github/workflows/deploy.yml`).
Trigger: push a `main`.
