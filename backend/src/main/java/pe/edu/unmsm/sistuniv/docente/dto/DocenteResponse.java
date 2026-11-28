package pe.edu.unmsm.sistuniv.docente.dto;

import pe.edu.unmsm.sistuniv.docente.Docente;

/** Datos que la API devuelve; evita exponer la entidad JPA. */
public record DocenteResponse(Long id, String nombres, String apellidos, String email) {

    public static DocenteResponse desde(Docente e) {
        return new DocenteResponse(e.getId(), e.getNombres(), e.getApellidos(), e.getEmail());
    }
}
