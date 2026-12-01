import { useMemo, useState } from 'react'
import { etiquetarTipoProducto, formatearImporte, normalizarTexto } from '../../utils/formato'

const PESTANIAS = [
  ['', 'Todos'],
  ['COMBO', 'Combos'],
  ['POCHOCLOS', 'Pochoclos'],
  ['BEBIDA', 'Bebidas'],
  ['DULCE', 'Dulces'],
]

const IMAGENES_PRODUCTOS_PREDETERMINADAS = {
  POCHOCLOS: '/images/consumibles/pochoclos.png',
  BEBIDA: '/images/consumibles/bebida.png',
  DULCE: '/images/consumibles/dulce.png',
  COMBO: '/images/consumibles/combo.png',
}

const ETIQUETAS_TAMANIOS_POCHOCLOS = {
  CHICO: 'chicos',
  MEDIANO: 'medianos',
  GRANDE: 'grandes',
  UNICO: '',
}

const DESCRIPCIONES_COMBOS = {
  'combo clasico': 'Pochoclos medianos y una gaseosa mediana.',
  'combo pareja': 'Pochoclos grandes y dos gaseosas medianas.',
  'combo familiar': 'Dos pochoclos grandes y cuatro gaseosas medianas.',
  'combo infantil': 'Pochoclos chicos, gaseosa chica y una golosina.',
}

function saborPochoclos(producto) {
  const nombre = normalizarTexto(producto.nombre)
  if (nombre.includes('dulce')) return 'Dulces'
  if (nombre.includes('salado')) return 'Salados'
  return producto.nombre.replace(/^pochoclos\s*/i, '') || 'Clásicos'
}

function describirProducto(producto) {
  if (producto.descripcion) return producto.descripcion
  if (producto.tipo === 'COMBO') return DESCRIPCIONES_COMBOS[normalizarTexto(producto.nombre)] || ''
  return ''
}

function construirElementosCatalogo(productosRecibidos, pestania) {
  const elementos = []
  const gruposPochoclos = new Map()

  productosRecibidos
    .filter((producto) => !pestania || producto.tipo === pestania)
    .forEach((producto) => {
      if (producto.tipo !== 'POCHOCLOS') {
        elementos.push({
          clave: `product-${producto.id}`,
          titulo: producto.nombre,
          variantes: [producto],
        })
        return
      }

      const clave = `popcorn-${producto.tamano}`
      let grupo = gruposPochoclos.get(clave)
      if (!grupo) {
        const tamanio = ETIQUETAS_TAMANIOS_POCHOCLOS[producto.tamano] || String(producto.tamano || '').toLowerCase()
        grupo = {
          clave,
          titulo: `Pochoclos${tamanio ? ` ${tamanio}` : ''}`,
          variantes: [],
        }
        gruposPochoclos.set(clave, grupo)
        elementos.push(grupo)
      }
      grupo.variantes.push(producto)
    })

  return elementos
}

export default function CatalogoCandy({ productosRecibidos, consumos, alCambiar }) {
  const [pestania, establecerPestania] = useState('')
  const [variantesSeleccionadas, establecerVariantesSeleccionadas] = useState({})
  const elementosCatalogo = useMemo(() => construirElementosCatalogo(productosRecibidos, pestania), [productosRecibidos, pestania])

  return (
    <>
      <div className="consumption-tabs">
        {PESTANIAS.map(([valor, etiqueta]) => (
          <button
            key={valor || 'all'}
            type="button"
            className={pestania === valor ? 'is-active' : ''}
            onClick={() => establecerPestania(valor)}
          >
            {etiqueta}
          </button>
        ))}
        <span className="count-pill">
          {elementosCatalogo.length} {elementosCatalogo.length === 1 ? 'opción' : 'opciones'}
        </span>
      </div>

      <div className="consumption-grid">
        {elementosCatalogo.map((elementoItem) => {
          const idSeleccionado = variantesSeleccionadas[elementoItem.clave]
          const productoActivo = elementoItem.variantes.find((variante) => variante.id === idSeleccionado)
            || elementoItem.variantes.find((variante) => Number(consumos[variante.id]) > 0)
            || elementoItem.variantes[0]
          const cantidadSeleccionada = Number(consumos[productoActivo.id]) || 0
          const totalSeleccionado = elementoItem.variantes.reduce(
            (total, variante) => total + (Number(consumos[variante.id]) || 0),
            0,
          )
          const urlImagen = productoActivo.imagenUrl || IMAGENES_PRODUCTOS_PREDETERMINADAS[productoActivo.tipo]
          const descripcion = describirProducto(productoActivo)

          return (
            <article
              key={elementoItem.clave}
              className={`consumption-card ${totalSeleccionado > 0 ? 'is-selected' : ''}`}
            >
              <div className="consumption-card__image">
                {urlImagen ? (
                  <img src={urlImagen} alt={elementoItem.titulo} />
                ) : (
                  <span>Sin imagen</span>
                )}
              </div>
              <span className="movie-chip">{etiquetarTipoProducto(productoActivo.tipo)}</span>
              <h3>{elementoItem.titulo}</h3>
              {descripcion && <p className="consumption-card__description">{descripcion}</p>}

              {elementoItem.variantes.length > 1 && (
                <div className="flavor-options" role="radiogroup" aria-label={`Sabor de ${elementoItem.titulo}`}>
                  {elementoItem.variantes.map((variante) => {
                    const cantidadVariante = Number(consumos[variante.id]) || 0
                    return (
                      <button
                        key={variante.id}
                        type="button"
                        role="radio"
                        aria-checked={variante.id === productoActivo.id}
                        className={variante.id === productoActivo.id ? 'is-active' : ''}
                        onClick={() => establecerVariantesSeleccionadas((actual) => ({
                          ...actual,
                          [elementoItem.clave]: variante.id,
                        }))}
                      >
                        {saborPochoclos(variante)}
                        {cantidadVariante > 0 && <span>{cantidadVariante}</span>}
                      </button>
                    )
                  })}
                </div>
              )}

              <p className="muted consumption-card__price">
                {productoActivo.tamano} · ${formatearImporte(productoActivo.precio)}
              </p>
              <div className="quantity-control">
                <button
                  type="button"
                  onClick={() => alCambiar(productoActivo.id, cantidadSeleccionada - 1)}
                  aria-label={`Quitar ${productoActivo.nombre}`}
                >
                  −
                </button>
                <strong>{cantidadSeleccionada}</strong>
                <button
                  type="button"
                  onClick={() => alCambiar(productoActivo.id, cantidadSeleccionada + 1)}
                  aria-label={`Agregar ${productoActivo.nombre}`}
                >
                  +
                </button>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
