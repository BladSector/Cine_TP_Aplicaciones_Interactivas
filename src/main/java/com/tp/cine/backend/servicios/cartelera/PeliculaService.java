package com.tp.cine.backend.servicios.cartelera;

import com.tp.cine.backend.modelo.entidades.Categoria;
import com.tp.cine.backend.modelo.entidades.Pelicula;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import com.tp.cine.backend.repositorios.cartelera.CategoriaRepository;
import com.tp.cine.backend.repositorios.cartelera.PeliculaRepository;

import java.util.List;

@Service
public class PeliculaService {
    private final PeliculaRepository peliculaRepository;
    private final CategoriaRepository categoriaRepository;

    public PeliculaService(PeliculaRepository peliculaRepository, CategoriaRepository categoriaRepository) {
        this.peliculaRepository = peliculaRepository;
        this.categoriaRepository = categoriaRepository;
    }

    public List<Pelicula> listar() {
        return peliculaRepository.findAll();
    }

    public Pelicula buscarPorId(int id) {
        return peliculaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una pelicula con ese id."));
    }

    public Pelicula guardar(String titulo, int duracion, String descripcion, String portadaUrl, int categoriaId) {
        validarDatos(titulo, duracion);
        Categoria categoria = buscarCategoria(categoriaId);
        Pelicula pelicula = new Pelicula(titulo.trim(), duracion, textoOpcional(descripcion), textoOpcional(portadaUrl), categoria);
        return peliculaRepository.save(pelicula);
    }

    public Pelicula actualizar(int id, String titulo, int duracion, String descripcion, String portadaUrl, int categoriaId) {
        validarDatos(titulo, duracion);
        Pelicula pelicula = buscarPorId(id);
        Categoria categoria = buscarCategoria(categoriaId);
        pelicula.actualizarDatos(titulo.trim(), duracion, textoOpcional(descripcion), textoOpcional(portadaUrl), categoria);
        return peliculaRepository.save(pelicula);
    }

    public void eliminar(int id) {
        Pelicula pelicula = buscarPorId(id);
        peliculaRepository.delete(pelicula);
    }

    private Categoria buscarCategoria(int id) {
        return categoriaRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "No existe una categoria con ese id."));
    }

    private void validarDatos(String titulo, int duracion) {
        if (titulo == null || titulo.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El titulo de la pelicula es obligatorio.");
        }
        if (duracion <= 0) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La duracion debe ser mayor a 0.");
        }
    }

    private String textoOpcional(String texto) {
        return texto == null ? "" : texto.trim();
    }
}
