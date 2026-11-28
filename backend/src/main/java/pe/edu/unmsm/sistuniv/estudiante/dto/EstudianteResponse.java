package pe.edu.unmsm.sistuniv.estudiante.dto;

import pe.edu.unmsm.sistuniv.estudiante.Estudiante;

/** Datos que la API devuelve; evita exponer la entidad JPA. */
public record EstudianteResponse(Long id, String nombres, String apellidos, String email) {

    public static EstudianteResponse desde(Estudiante e) {
        return new EstudianteResponse(e.getId(), e.getNombres(), e.getApellidos(), e.getEmail());
    }
}
