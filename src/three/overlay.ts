import * as THREE from 'three'
import type { NormalizedLandmark } from '@mediapipe/tasks-vision'
import { crearMontura } from './montura'

const FOV_VERTICAL = 63 // supuesto; calibrar con la cámara real
const DISTANCIA_OJOS_CM = 9 // comisuras externas (landmarks 33 y 263)
const AVANCE_CM = 1.5 // la montura queda por delante de las comisuras

export class OverlayMontura {
  private renderer: THREE.WebGLRenderer
  private scene = new THREE.Scene()
  private camera = new THREE.PerspectiveCamera(FOV_VERTICAL, 1, 0.1, 1000)
  private montura = crearMontura(0x1a1a1a)
  private pos = new THREE.Vector3()
  private quat = new THREE.Quaternion()
  private esc = new THREE.Vector3()
  private matriz = new THREE.Matrix4()
  private avance = new THREE.Vector3()

  constructor(canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
    this.renderer.setClearColor(0x000000, 0)
    this.scene.add(new THREE.AmbientLight(0xffffff, 1.6))
    const luz = new THREE.DirectionalLight(0xffffff, 2)
    luz.position.set(0, 20, 30)
    this.scene.add(luz)
    this.montura.grupo.visible = false
    this.scene.add(this.montura.grupo)
  }

  ajustar(ancho: number, alto: number) {
    this.renderer.setSize(ancho, alto, false)
    this.camera.aspect = ancho / alto
    this.camera.updateProjectionMatrix()
  }

  setColor(hex: string) {
    this.montura.marco.color.set(hex)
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

    this.matriz.fromArray(matriz).decompose(new THREE.Vector3(), this.quat, this.esc)
    this.avance.set(0, 0, AVANCE_CM).applyQuaternion(this.quat)
    this.montura.grupo.position.copy(this.pos).add(this.avance)
    this.montura.grupo.quaternion.copy(this.quat)
    this.montura.grupo.visible = true
    this.renderer.render(this.scene, this.camera)
  }

  ocultar() {
    this.montura.grupo.visible = false
    this.renderer.render(this.scene, this.camera)
  }

  dispose() {
    this.renderer.dispose()
  }
}
