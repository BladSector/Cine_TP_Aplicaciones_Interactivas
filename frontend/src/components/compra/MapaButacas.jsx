import { Armchair } from 'lucide-react'
import { etiquetaButaca } from '../../utils/formato'

export default function MapaButacas({
  butacasRecibidas,
  butacasSeleccionadas,
  estaNoDisponible,
  estaPendiente = () => false,
  alAlternar,
}) {
  if (!butacasRecibidas.length) {
    return <div className="info-box">No hay butacas disponibles en esta sala.</div>
  }

  const filas = [...new Set(butacasRecibidas.map((butacaItem) => butacaItem.fila))]
  const maxNumero = Math.max(...butacasRecibidas.map((butacaItem) => butacaItem.numero))

  return (
    <div className="seat-map">
      <div className="screen-shape">Pantalla</div>
      <div className="seat-matrix">
        {filas.map((fila) => (
          <div key={fila} className="seat-row">
            <span className="seat-row-label">{fila}</span>
            {Array.from({ length: maxNumero }, (_, indice) => {
              const numero = indice + 1
              const butaca = butacasRecibidas.find((butacaItem) => butacaItem.fila === fila && butacaItem.numero === numero)
              if (!butaca) return <span key={`${fila}-${numero}`} className="seat-gap" />

              const seleccionado = butacasSeleccionadas.some((butacaItem) => butacaItem.id === butaca.id)
              const noDisponible = estaNoDisponible(butaca)
              const pendiente = estaPendiente(butaca)
              const etiqueta = etiquetaButaca(butaca)
              const accesible = butaca.espacioSillaDeRuedas === true
              const descripcion = `${accesible ? 'Espacio para silla de ruedas' : 'Butaca'} ${etiqueta}`

              return (
                <button
                  key={butaca.id}
                  type="button"
                  className={`seat-button ${seleccionado ? 'is-selected' : ''} ${noDisponible ? 'is-blocked' : ''} ${pendiente ? 'is-pending' : ''}`}
                  disabled={noDisponible || pendiente}
                  onClick={() => alAlternar(butaca)}
                  aria-label={descripcion}
                  aria-pressed={seleccionado}
                  title={descripcion}
                >
                  {accesible ? <span className="seat-button__wheelchair" aria-hidden="true">♿︎</span>
                    : <Armchair className="seat-button__icon" aria-hidden="true" strokeWidth={2.4} />}
                  <span>{etiqueta}</span>
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="seat-legend">
        <span><span aria-hidden="true">♿</span> Espacio para silla de ruedas</span>
        <span>
          <i className="legend-seat available" /> Disponibles
        </span>
        <span>
          <i className="legend-seat selected" /> Seleccionadas
        </span>
        <span>
          <i className="legend-seat blocked" /> Ocupadas
        </span>
      </div>
    </div>
  )
}
