import * as THREE from 'three'

/** Montura procedural de prueba. Unidades: centímetros. Origen: puente; patillas hacia -Z. */
export function crearMontura(color: number) {
  const grupo = new THREE.Group()
  const marco = new THREE.MeshStandardMaterial({ color, metalness: 0.3, roughness: 0.4 })
  const cristal = new THREE.MeshPhysicalMaterial({
    color: 0x99bbff,
    transparent: true,
    opacity: 0.18,
    roughness: 0,
  })

  for (const lado of [-1, 1]) {
    const aro = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.2, 12, 40), marco)
    aro.position.set(lado * 3.3, 0, 0)
    const lente = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), cristal)
    lente.position.copy(aro.position)
    const patilla = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 12, 8), marco)
    patilla.rotation.x = Math.PI / 2
    patilla.position.set(lado * 5.5, 0.2, -6)
    grupo.add(aro, lente, patilla)
  }
  const puente = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.15, 8, 16, Math.PI), marco)
  puente.position.set(0, 0.4, 0)
  grupo.add(puente)

  return { grupo, marco }
}
