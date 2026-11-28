package pe.edu.unmsm.sistuniv.curso;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import pe.edu.unmsm.sistuniv.docente.Docente;

@Entity
@Table(name = "curso")
public class Curso {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 120)
    private String nombre;

    /** Docente que imparte el curso (un docente puede tener varios cursos). */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "docente_id")
    private Docente docente;

    protected Curso() {
    }

    public Curso(String nombre, Docente docente) {
        this.nombre = nombre;
        this.docente = docente;
    }

    public Long getId() { return id; }
    public String getNombre() { return nombre; }
    public Docente getDocente() { return docente; }
    public void setNombre(String nombre) { this.nombre = nombre; }
    public void setDocente(Docente docente) { this.docente = docente; }
}
