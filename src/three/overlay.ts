import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { crearMontura } from './montura'
import { urlModelo, type Montura } from './catalogo'

const FOV_VERTICAL = 63 // supuesto; calibrar con la cámara real
const DISTANCIA_OJOS_CM = 9 // comisuras externas (landmarks 33 y 263)
const AVANCE_CM = 1.5 // la montura queda por delante de las comisuras
// Cabeza aproximada (cm, respecto al plano de los lentes): oculta las patillas del lado lejano.
const CABEZA_RADIOS = { x: 7, y: 9.5, z: 9 }
const CABEZA_CENTRO = { x: 0, y: -1.5, z: -9.4 }

function liberar(obj: THREE.Object3D) {
  obj.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose()
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) m.dispose()
    }
  })
}

/** Centra el modelo en X/Y, apoya el frente en Z=0 y lo escala al ancho pedido (cm). */
function normalizar(modelo: THREE.Object3D, m: Montura): THREE.Object3D {
  const caja = new THREE.Box3().setFromObject(modelo)
  const tam = caja.getSize(new THREE.Vector3())
  const centro = caja.getCenter(new THREE.Vector3())
  const k = m.anchoCm / tam.x
  const o = m.offset ?? { x: 0, y: 0, z: 0 }
  modelo.scale.setScalar(k)
  modelo.position.set(-centro.x * k + o.x, -centro.y * k + o.y, -caja.max.z * k + o.z)
  const contenedor = new THREE.Group()
  contenedor.add(modelo)
  return contenedor
}

export class OverlayMontura {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV_VERTICAL, 1, 0.1, 1000)
  private soporte = new THREE.Group()
  private actual: THREE.Object3D | null = null
  private marco: THREE.MeshStandardMaterial | null = null
  private cargador = new GLTFLoader()
  private ticket = 0
  private pos = new THREE.Vector3()
  private quat = new THREE.Quaternion()
  private matriz = new THREE.Matrix4()
  private avance = new THREE.Vector3()

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    this.renderer.setClearColor(0x000000, 0)
    const pmrem = new THREE.PMREMGenerator(this.renderer)
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    pmrem.dispose()
    this.scene.add(new THREE.AmbientLight(0xffffff, 0.8))
    const luz = new THREE.DirectionalLight(0xffffff, 1.5)
    luz.position.set(0, 20, 30)
    this.scene.add(luz)
    const cabeza = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshBasicMaterial({ colorWrite: false }),
    )
    cabeza.scale.set(CABEZA_RADIOS.x, CABEZA_RADIOS.y, CABEZA_RADIOS.z)
    cabeza.position.set(CABEZA_CENTRO.x, CABEZA_CENTRO.y, CABEZA_CENTRO.z)
    cabeza.renderOrder = -1
    this.soporte.add(cabeza)
    this.soporte.visible = false
    this.scene.add(this.soporte)
  }

  /** Cambia la montura mostrada. Ignora respuestas obsoletas si se pide otra antes. */
  async cargar(m: Montura) {
    const mio = ++this.ticket
    let obj: THREE.Object3D
    let marco: THREE.MeshStandardMaterial | null = null
    if (m.tipo === 'procedural') {
      const r = crearMontura(0x1a1a1a)
      obj = r.grupo
      marco = r.marco
    } else {
      const gltf = await this.cargador.loadAsync(urlModelo(m))
      obj = normalizar(gltf.scene, m)
    }
    if (mio !== this.ticket) {
      liberar(obj)
      return
    }
    if (this.actual) {
      this.soporte.remove(this.actual)
      liberar(this.actual)
    }
    this.soporte.add(obj)
    this.actual = obj
    this.marco = marco
  }

  ajustar(ancho: number, alto: number) {
    this.renderer.setSize(ancho, alto, false)
    this.camera.aspect = ancho / alto
    this.camera.updateProjectionMatrix()
  }

  /** Solo afecta a monturas procedurales. */
  setColor(hex: string) {
    this.marco?.color.set(hex)
  }

  actualizar(puntos: NormalizedLandmark[], matriz: number[], ancho: number, alto: number) {
    const a = puntos[33]
    const b = puntos[263]
    const pxOjos = Math.hypot((b.x - a.x) * ancho, (b.y - a.y) * alto)
    const focalPx = alto / 2 / Math.tan(THREE.MathUtils.degToRad(FOV_VERTICAL / 2))
    const profundidad = (focalPx * DISTANCIA_OJOS_CM) / pxOjos

    const ndcX = ((a.x + b.x) / 2) * 2 - 1
    const ndcY = 1 - ((a.y + b.y) / 2) * 2
    const altoVista = 2 * profundidad * Math.tan(THREE.MathUtils.degToRad(FOV_VERTICAL / 2))
    this.pos.set((ndcX * altoVista * this.camera.aspect) / 2, (ndcY * altoVista) / 2, -profundidad)

    this.matriz.fromArray(matriz).decompose(new THREE.Vector3(), this.quat, new THREE.Vector3())
    this.avance.set(0, 0, AVANCE_CM).applyQuaternion(this.quat)
    this.soporte.position.copy(this.pos).add(this.avance)
    this.soporte.quaternion.copy(this.quat)
    this.soporte.visible = this.actual !== null
    this.renderer.render(this.scene, this.camera)
  }

  ocultar() {
    this.soporte.visible = false
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.ticket++
    if (this.actual) liberar(this.actual)
    this.renderer.dispose()
  }
}
