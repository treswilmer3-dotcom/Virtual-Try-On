# Documento Maestro — Óptica Familiar · Virtual Try-On

| Control | Valor |
|---|---|
| Versión | 0.2 |
| Fecha | 09-12-2026 |
| Estado | Fase 1 cerrada · Fase 2 (MVP) en curso |
| Base | v0.1 (09-12-2026) |

## 1. Cambios respecto a v0.1
- Distribución: **AlmaLinux 10.3** (WSL2, distro `AlmaLinux-App1-10`), no 9.x.
- Node.js: **26.15.0 LTS** instalado desde el binario oficial con SHA256 verificado (sin `dnf`; actualización manual). En producción Node solo existirá dentro de la imagen de build.
- MediaPipe: se usa `@mediapipe/tasks-vision` (`FaceLandmarker`), reemplaza al paquete "Face Mesh" antiguo. Modelo y wasm se sirven localmente (`npm run setup:mediapipe`).
- Docker Engine 29.10.1 y Compose v5.8.1 instalados en App 1 (por el responsable del proyecto).
- Repositorio remoto: `git@github.com:treswilmer3-dotcom/Virtual-Try-On.git` (acceso por deploy key de `virtualtryon`).
- Sistema principal: Angular 22, .NET 10, PostgreSQL 18 (contexto, sin integración inicial).

## 2. Entorno registrado (App 1)
| Elemento | Valor |
|---|---|
| SO | AlmaLinux 10.3 (Mauve Lion), kernel 6.18.40.1 WSL2 |
| Recursos | 16 núcleos, 7,3 GiB RAM, ~955 GiB libres |
| Usuario | `virtualtryon` (grupo `wheel`, sudo sin contraseña; solo desarrollo local) |
| Git | 2.52.1 |
| Node / npm | 26.15.0 / 11.21.3 |
| Docker / Compose | 29.10.1 / v5.8.1 |
| React / TypeScript / Vite | 19.3.1 / 7.0.2 / 8.4.2 |
| three / MediaPipe tasks-vision | 0.187.0 / 1.3.0 |

Acceso: `wsl -d AlmaLinux-App1-10 -u virtualtryon`. Proyecto en `~/virtual-try-on`.

## 3. Decisiones
| ID | Decisión | Estado |
|---|---|---|
| DEC-001 | Aplicación independiente del sistema principal | Acordado |
| DEC-002 | React + TypeScript (Vite) | Acordado |
| DEC-003 | MediaPipe FaceLandmarker + getUserMedia + Three.js (WebGL) | Acordado |
| DEC-004 | WSL2 + AlmaLinux 10 | Acordado |
| DEC-005 | Docker Engine + Compose en AlmaLinux (sin Docker Desktop) | Acordado |
| DEC-006 | Git/GitHub; Docker Hub solo con imágenes validadas y versionadas | Acordado |
| DEC-007 | Sin backend ni base de datos en el MVP | Acordado |
| DEC-008 | Versiones LTS/estables más recientes | Acordado |

## 4. Fases
| Fase | Estado |
|---|---|
| 1. Preparación del entorno | Completada |
| 2. MVP: cámara, malla facial, montura 3D | En curso (montura procedural de prueba) |
| 3. Catálogo de monturas | Pendiente |
| 4. Pruebas y optimización | Pendiente |
| 5. Despliegue | Pendiente |
| 6. Evaluación de integración | Posterior al MVP |

## 5. Pendientes
- **Modelos de monturas:** recomendado GLB 3D (oclusión de patillas, calibración por distancia interpupilar); definir con la óptica.
- **Calibración:** el MVP asume FOV de cámara 63° y 9 cm entre comisuras externas de los ojos; validar con cámara real.
- **Kiosco:** cámara, pantalla, resolución, iluminación.
- **HTTPS:** necesario para probar desde otros equipos (la cámara solo funciona en `localhost` o HTTPS).
- **Producción:** plataforma y método de despliegue.
- **Privacidad:** el video se procesa solo en el equipo; revisar cumplimiento de la ley de protección de datos personales de Ecuador.
- **Git:** identidad de commits y primer push (a orden del responsable).

## 6. Control de cambios
| Versión | Fecha | Descripción |
|---|---|---|
| 0.1 | 09-12-2026 | Definición inicial |
| 0.2 | 09-12-2026 | Entorno real, versiones, cambios de MediaPipe, Node y SO |
