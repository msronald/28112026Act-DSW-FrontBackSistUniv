package pe.edu.unmsm.sistuniv.estudiante;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import pe.edu.unmsm.sistuniv.common.error.ConflictoException;
import pe.edu.unmsm.sistuniv.common.error.RecursoNoEncontradoException;
import pe.edu.unmsm.sistuniv.estudiante.dto.EstudianteRequest;
import pe.edu.unmsm.sistuniv.estudiante.dto.EstudianteResponse;

/** Pruebas unitarias de las reglas de negocio (sin base de datos). */
@ExtendWith(MockitoExtension.class)
class EstudianteServiceTest {

    @Mock
    EstudianteRepository repository;

    @InjectMocks
    EstudianteService service;

    @Test
    void crearNormalizaEspaciosYEmail() {
        when(repository.existsByEmailIgnoreCase("ana@unmsm.edu.pe")).thenReturn(false);
        when(repository.save(any(Estudiante.class))).thenAnswer(inv -> inv.getArgument(0));

        EstudianteResponse r = service.crear(
                new EstudianteRequest("  Ana ", " Torres ", " ANA@unmsm.edu.pe "));

        assertThat(r.nombres()).isEqualTo("Ana");
        assertThat(r.apellidos()).isEqualTo("Torres");
        assertThat(r.email()).isEqualTo("ana@unmsm.edu.pe");
    }

    @Test
    void crearConEmailDuplicadoLanzaConflicto() {
        when(repository.existsByEmailIgnoreCase("ana@unmsm.edu.pe")).thenReturn(true);

        assertThatThrownBy(() -> service.crear(
                new EstudianteRequest("Ana", "Torres", "ana@unmsm.edu.pe")))
                .isInstanceOf(ConflictoException.class);
        verify(repository, never()).save(any());
    }

    @Test
    void actualizarInexistenteLanzaNoEncontrado() {
        when(repository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.actualizar(99L,
                new EstudianteRequest("Ana", "Torres", "ana@unmsm.edu.pe")))
                .isInstanceOf(RecursoNoEncontradoException.class);
    }

    @Test
    void actualizarConEmailDeOtroEstudianteLanzaConflicto() {
        when(repository.findById(1L)).thenReturn(
                Optional.of(new Estudiante("Ana", "Torres", "ana@unmsm.edu.pe")));
        when(repository.existsByEmailIgnoreCaseAndIdNot("luis@unmsm.edu.pe", 1L)).thenReturn(true);

        assertThatThrownBy(() -> service.actualizar(1L,
                new EstudianteRequest("Ana", "Torres", "luis@unmsm.edu.pe")))
                .isInstanceOf(ConflictoException.class);
    }

    @Test
    void eliminarInexistenteLanzaNoEncontrado() {
        when(repository.findById(5L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.eliminar(5L))
                .isInstanceOf(RecursoNoEncontradoException.class);
        verify(repository, never()).delete(any());
    }
}
