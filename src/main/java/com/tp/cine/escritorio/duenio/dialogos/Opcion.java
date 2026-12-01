package com.tp.cine.escritorio.duenio.dialogos;

public record Opcion(int id, String nombre) {
    @Override
    public String toString() {
        return nombre;
    }
}
