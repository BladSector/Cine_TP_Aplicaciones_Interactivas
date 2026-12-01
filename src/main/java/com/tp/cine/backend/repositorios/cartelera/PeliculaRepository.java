package com.tp.cine.backend.repositorios.cartelera;

import com.tp.cine.backend.modelo.entidades.Pelicula;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PeliculaRepository extends JpaRepository<Pelicula, Integer> {
}
