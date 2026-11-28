package pe.edu.unmsm.sistuniv.seguridad.dto;

import pe.edu.unmsm.sistuniv.seguridad.Rol;

/** Datos mínimos que el frontend necesita sobre el usuario autenticado. */
public record UsuarioActual(Long id, String username, Rol rol, String nombre) {
}
