export type Montura = {
  id: string
  nombre: string
  tipo: 'procedural' | 'glb'
  /** Ruta relativa a /catalogo/ (solo tipo glb). */
  archivo?: string
  /** Ancho total de la montura en cm. */
  anchoCm: number
  /** Ajuste fino en cm respecto al punto de anclaje. */
  offset?: { x: number; y: number; z: number }
}

export async function cargarCatalogo(): Promise<Montura[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}catalogo/catalogo.json`)
  if (!res.ok) throw new Error(`No se pudo cargar el catálogo (${res.status})`)
  return res.json()
}

export function urlModelo(m: Montura): string {
  return `${import.meta.env.BASE_URL}catalogo/${m.archivo}`
}
