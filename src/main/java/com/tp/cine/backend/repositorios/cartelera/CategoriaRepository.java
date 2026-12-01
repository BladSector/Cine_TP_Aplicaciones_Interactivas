package com.tp.cine.backend.repositorios.cartelera;

import com.tp.cine.backend.modelo.entidades.Categoria;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoriaRepository extends JpaRepository<Categoria, Integer> {
}
