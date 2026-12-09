import { useEffect, useRef, useState } from 'react'
import { DrawingUtils, FaceLandmarker, FilesetResolver } from '@mediapipe/tasks-vision'
import { OverlayMontura } from '../three/overlay'
import { cargarCatalogo, type Montura } from '../three/catalogo'

type Estado = 'inicial' | 'cargando' | 'activo' | 'error'

const COLORES = [
  { nombre: 'Negro', hex: '#1a1a1a' },
  { nombre: 'Dorado', hex: '#c9a227' },
  { nombre: 'Azul', hex: '#0869CE' },
  { nombre: 'Carey', hex: '#7b4a22' },
]

export default function FaceCamera() {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const canvas3dRef = useRef<HTMLCanvasElement>(null)
  const detenerRef = useRef<(() => void) | null>(null)
  const overlayRef = useRef<OverlayMontura | null>(null)
  const mallaRef = useRef(true)
  const colorRef = useRef(COLORES[0].hex)
  const [estado, setEstado] = useState<Estado>('inicial')
  const [mensaje, setMensaje] = useState('')
  const [rostros, setRostros] = useState(0)
  const [fps, setFps] = useState(0)
  const [color, setColor] = useState(COLORES[0].hex)
  const [malla, setMalla] = useState(true)
  const [catalogo, setCatalogo] = useState<Montura[]>([])
  const [monturaId, setMonturaId] = useState('')
  const monturaRef = useRef<Montura | null>(null)

  useEffect(() => () => detenerRef.current?.(), [])
  useEffect(() => {
    colorRef.current = color
    overlayRef.current?.setColor(color)
  }, [color])
  useEffect(() => {
    cargarCatalogo()
      .then((c) => {
        setCatalogo(c)
        if (c[0]) setMonturaId(c[0].id)
      })
      .catch((e) => setMensaje(String(e)))
  }, [])
  useEffect(() => {
    const m = catalogo.find((x) => x.id === monturaId) ?? null
    monturaRef.current = m
    if (m) overlayRef.current?.cargar(m).then(() => overlayRef.current?.setColor(colorRef.current)).catch((e) => setMensaje(String(e)))
  }, [monturaId, catalogo])
  useEffect(() => {
    mallaRef.current = malla
  }, [malla])

  async function iniciar() {
    setEstado('cargando')
    setMensaje('')
    let stream: MediaStream | null = null
    let landmarker: FaceLandmarker | null = null
    let overlay: OverlayMontura | null = null
    let raf = 0
    let activo = true

    const detener = () => {
      activo = false
      cancelAnimationFrame(raf)
      stream?.getTracks().forEach((t) => t.stop())
      landmarker?.close()
      overlay?.dispose()
      overlayRef.current = null
      detenerRef.current = null
    }
    detenerRef.current = detener

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      const video = videoRef.current!
      video.srcObject = stream
      await video.play()

      const base = import.meta.env.BASE_URL
      const fileset = await FilesetResolver.forVisionTasks(`${base}mediapipe/wasm`)
      landmarker = await FaceLandmarker.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${base}models/face_landmarker.task`, delegate: 'GPU' },
        runningMode: 'VIDEO',
        numFaces: 1,
        outputFacialTransformationMatrixes: true,
      })
      if (!activo) return

      overlay = new OverlayMontura(canvas3dRef.current!)
      overlayRef.current = overlay
      if (monturaRef.current) await overlay.cargar(monturaRef.current)
      overlay.setColor(color)
      if (!activo) return

      const canvas = canvasRef.current!
      const ctx = canvas.getContext('2d')!
      const dibujo = new DrawingUtils(ctx)
      let ultimoTiempo = -1
      let marcaFps = performance.now()
      let cuadros = 0

      const bucle = () => {
        if (!activo || !landmarker || !overlay) return
        if (video.currentTime !== ultimoTiempo) {
          ultimoTiempo = video.currentTime
          if (canvas.width !== video.videoWidth) {
            canvas.width = video.videoWidth
            canvas.height = video.videoHeight
            overlay.ajustar(video.videoWidth, video.videoHeight)
          }
          const res = landmarker.detectForVideo(video, performance.now())
          ctx.clearRect(0, 0, canvas.width, canvas.height)
          const puntos = res.faceLandmarks[0]
          const matriz = res.facialTransformationMatrixes[0]
          if (puntos && matriz) {
            if (mallaRef.current) {
              dibujo.drawConnectors(puntos, FaceLandmarker.FACE_LANDMARKS_TESSELATION, {
                color: '#ffffff30',
                lineWidth: 0.5,
              })
              dibujo.drawConnectors(puntos, FaceLandmarker.FACE_LANDMARKS_CONTOURS, {
                color: '#2999F5',
                lineWidth: 1.5,
              })
            }
            overlay.actualizar(puntos, Array.from(matriz.data), canvas.width, canvas.height)
          } else {
            overlay.ocultar()
          }
          setRostros((n) => (n === res.faceLandmarks.length ? n : res.faceLandmarks.length))
          cuadros++
          const ahora = performance.now()
          if (ahora - marcaFps >= 1000) {
            setFps(Math.round((cuadros * 1000) / (ahora - marcaFps)))
            cuadros = 0
            marcaFps = ahora
          }
        }
        raf = requestAnimationFrame(bucle)
      }
      setEstado('activo')
      bucle()
    } catch (e) {
      detener()
      setEstado('error')
      setMensaje(
        e instanceof DOMException && e.name === 'NotAllowedError'
          ? 'Permiso de cámara denegado. Habilítalo en el navegador y reintenta.'
          : `No se pudo iniciar: ${e instanceof Error ? e.message : String(e)}`,
      )
    }
  }

  function parar() {
    detenerRef.current?.()
    setEstado('inicial')
    setRostros(0)
    setFps(0)
  }

  return (
    <section className="camara">
      <div className="escenario">
        <video ref={videoRef} playsInline muted />
        <canvas ref={canvasRef} />
        <canvas ref={canvas3dRef} />
        {estado !== 'activo' && (
          <div className="velo">
            {estado === 'cargando' ? 'Cargando cámara y modelo…' : 'La cámara está apagada'}
          </div>
        )}
      </div>
      <div className="barra">
        {estado === 'activo' ? (
          <button onClick={parar}>Detener cámara</button>
        ) : (
          <button onClick={iniciar} disabled={estado === 'cargando'}>
            Activar cámara
          </button>
        )}
        <span>Rostros: {rostros}</span>
        <span>{fps} FPS</span>
        <label>
          <input type="checkbox" checked={malla} onChange={(e) => setMalla(e.target.checked)} /> Malla
        </label>
      </div>
      <div className="monturas">
        {catalogo.map((m) => (
          <button key={m.id} className={m.id === monturaId ? 'sel' : ''} onClick={() => setMonturaId(m.id)}>
            {m.nombre}
          </button>
        ))}
      </div>
      {catalogo.find((m) => m.id === monturaId)?.tipo === 'procedural' && (
      <div className="colores">
        {COLORES.map((c) => (
          <button
            key={c.hex}
            className={c.hex === color ? 'sel' : ''}
            style={{ background: c.hex }}
            title={c.nombre}
            aria-label={c.nombre}
            onClick={() => setColor(c.hex)}
          />
        ))}
      </div>
      )}
      {mensaje && <p className="error">{mensaje}</p>}
      <p className="nota">La imagen se procesa solo en tu equipo; no se envía ni se guarda.</p>
    </section>
  )
}
