# Óptica Familiar · Virtual Try-On

Probador virtual de monturas: cámara, seguimiento facial (MediaPipe) y montura 3D (Three.js) en el navegador. La imagen se procesa solo en el equipo del usuario.

## Requisitos
Node.js 26 LTS (ver `.nvmrc`).

## Uso
```bash
npm install
npm run setup:mediapipe   # copia los wasm y descarga el modelo (no se versionan)
npm run dev               # http://localhost:5173
npm run build
npm run lint
```

La cámara solo funciona en `localhost` o con HTTPS.

## Documentación
- [Documento maestro](docs/DOCUMENTO_MAESTRO_v0.2.md)
