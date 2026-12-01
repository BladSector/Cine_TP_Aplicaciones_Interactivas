const PASOS = [
  { clave: 'acceso', etiqueta: 'Acceso' },
  { clave: 'funcion', etiqueta: 'Función' },
  { clave: 'butacas', etiqueta: 'Butacas' },
  { clave: 'candy', etiqueta: 'Candy · opcional' },
  { clave: 'pago', etiqueta: 'Pago' },
]

export default function PasosCompra({ actual }) {
  const indiceActual = PASOS.findIndex((paso) => paso.clave === actual)

  return (
    <ol className="purchase-stepper" aria-label="Pasos de compra">
      {PASOS.map((paso, indice) => {
        const estado =
          indice < indiceActual ? 'done' : indice === indiceActual ? 'current' : 'todo'
        return (
          <li key={paso.clave} className={`purchase-stepper__item purchase-stepper__item--${estado}`}>
            <span className="purchase-stepper__num">{indice + 1}</span>
            <span className="purchase-stepper__label">{paso.etiqueta}</span>
          </li>
        )
      })}
    </ol>
  )
}
