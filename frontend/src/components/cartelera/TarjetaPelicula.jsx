import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatearFormatoFuncion, formatearIdioma, formatearDiaFuncion, formatearImporte, horaCorta } from '../../utils/formato'

function idiomaAbreviado(idioma) {
  if (idioma === 'ESPANIOL') return 'Doblada'
  if (idioma === 'SUBTITULADA') return 'Subtitulada'
  return formatearIdioma(idioma)
}

export default function TarjetaPelicula({ pelicula, funcionesRecibidas, alSeleccionarFuncion, mostrarFechas = false }) {
  const [horariosAbiertos, establecerHorariosAbiertos] = useState(false)

  const agrupados = {}
  for (const funcionItem of funcionesRecibidas) {
    const clave = `${mostrarFechas ? funcionItem.fecha : ''}|${funcionItem.formato}|${funcionItem.idioma}`
    if (!agrupados[clave]) {
      agrupados[clave] = []
    }
    agrupados[clave].push(funcionItem)
  }

  const precioMinimo = funcionesRecibidas.length > 0
    ? Math.min(...funcionesRecibidas.map((funcionItem) => funcionItem.precioEntrada))
    : 0

  const funcionesAgrupadas = Object.entries(agrupados).sort(([primeraClave], [segundaClave]) => {
    const [primeraFecha, primerFormato, primerIdioma] = primeraClave.split('|')
    const [segundaFecha, segundoFormato, segundoIdioma] = segundaClave.split('|')
    const ordenFormatos = { DOS_D: 0, TRES_D: 1 }
    const ordenIdiomas = { ESPANIOL: 0, SUBTITULADA: 1 }

    return (
      primeraFecha.localeCompare(segundaFecha) ||
      (ordenFormatos[primerFormato] ?? 9) - (ordenFormatos[segundoFormato] ?? 9) ||
      (ordenIdiomas[primerIdioma] ?? 9) - (ordenIdiomas[segundoIdioma] ?? 9)
    )
  })

  // Si mostrarFechas es false (Cartelera), queda siempre expandido.
  // Si mostrarFechas es true (Películas), depende del botón desplegable.
  const estaExpandido = !mostrarFechas || horariosAbiertos

  return (
    <article className="movie-card">
      <Link
        to={`/pelicula/${pelicula.id}`}
        className="movie-card__poster"
        aria-label={`Ver ${pelicula.titulo}`}
      >
        {pelicula.portadaUrl ? (
          <img src={pelicula.portadaUrl} alt={`Portada de ${pelicula.titulo}`} />
        ) : (
          <div className="movie-card__placeholder" aria-hidden="true">
            <span>{pelicula.titulo}</span>
          </div>
        )}
      </Link>

      <div className="movie-card__body">
        <div className="movie-card__meta">
          <span>{pelicula.duracion} min</span>
          <span>·</span>
          <span>{pelicula.categoriaNombre}</span>
        </div>
        <h3>{pelicula.titulo}</h3>
        <p className="movie-card__desc">{pelicula.descripcion}</p>

        {mostrarFechas && (
          <button
            type="button"
            className="movie-card__schedule-toggle"
            aria-expanded={horariosAbiertos}
            aria-controls={`movie-schedule-${pelicula.id}`}
            onClick={() => establecerHorariosAbiertos((abierto) => !abierto)}
          >
            <span>{horariosAbiertos ? 'Ocultar funciones' : 'Ver funciones'}</span>
            <ChevronDown size={18} aria-hidden="true" />
          </button>
        )}

        <div
          id={`movie-schedule-${pelicula.id}`}
          className={`movie-card__schedule${estaExpandido ? ' is-expanded' : ''}`}
        >
          <p className="movie-card__schedule-label">
            {funcionesRecibidas.length === 0 ? 'Sin funciones programadas.' : 'Horarios:'}
          </p>
          {funcionesAgrupadas.map(([clave, lista], indice) => {
            const [fecha, formato, idioma] = clave.split('|')
            const comienzaDia = mostrarFechas && (
              indice === 0 || funcionesAgrupadas[indice - 1][0].split('|')[0] !== fecha
            )
            const terminaDia = mostrarFechas && (
              indice === funcionesAgrupadas.length - 1 || funcionesAgrupadas[indice + 1][0].split('|')[0] !== fecha
            )
            return (
              <div key={clave}>
                {comienzaDia && <h4 className="movie-card__day">{formatearDiaFuncion(fecha)}</h4>}
                <div className={`movie-card__sessions${terminaDia ? ' movie-card__sessions--day-end' : ''}`}>
                  <div className="movie-card__format">
                    <span>{formatearFormatoFuncion(formato)}</span>
                    <span>{idiomaAbreviado(idioma)}</span>
                  </div>
                  <div className="session-list">
                    {lista
                      .slice()
                      .sort((a, b) => String(a.horario).localeCompare(String(b.horario)))
                      .map((funcionItem) => (
                        <button
                          key={funcionItem.id}
                          type="button"
                          className="session-chip"
                          title={`${horaCorta(funcionItem.horario)} · ${funcionItem.salaNombre || 'Sala a confirmar'}`}
                          onClick={() => alSeleccionarFuncion(funcionItem)}
                        >
                          {horaCorta(funcionItem.horario)}
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        <div className="movie-card__footer">
          <span className="movie-card__price">{funcionesRecibidas.length > 0 ? `Desde $${formatearImporte(precioMinimo)}` : 'Sin funciones programadas'}</span>
        </div>
      </div>
    </article>
  )
}