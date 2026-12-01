package com.tp.cine.backend.repositorios.ventas;

import com.tp.cine.backend.modelo.entidades.Membresia;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MembresiaRepository extends JpaRepository<Membresia, Integer> {
    List<Membresia> findAllByOrderByPrecioMensualAsc();
}
