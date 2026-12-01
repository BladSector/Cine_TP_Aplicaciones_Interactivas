export default function FiltrosCatalogo({
  categorias, categoriaId, alCambiarCategoria,
  formato, alCambiarFormato, idioma, alCambiarIdioma,
}) {
  return (
    <div className="filters">
      <p className="filters__intro">Buscar por:</p>
      <label>
        Género
        <select value={categoriaId} onChange={(evento) => alCambiarCategoria(evento.target.value)}>
          <option value="">Todos</option>
          {categorias.map((categoria) => (
            <option key={categoria.id} value={categoria.id}>{categoria.nombre}</option>
          ))}
        </select>
      </label>
      <label>
        Formato
        <select value={formato} onChange={(evento) => alCambiarFormato(evento.target.value)}>
          <option value="">Todos los formatos</option>
          <option value="DOS_D">2D</option>
          <option value="TRES_D">3D</option>
        </select>
      </label>
      <label>
        Idioma
        <select value={idioma} onChange={(evento) => alCambiarIdioma(evento.target.value)}>
          <option value="">Todos los idiomas</option>
          <option value="ESPANIOL">Doblada</option>
          <option value="SUBTITULADA">Subtitulada</option>
        </select>
      </label>
    </div>
  )
}
