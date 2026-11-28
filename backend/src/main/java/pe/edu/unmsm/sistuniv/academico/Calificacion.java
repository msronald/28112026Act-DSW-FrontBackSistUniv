package pe.edu.unmsm.sistuniv.academico;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

/** Nota (0 a 20) de una evaluación dentro de una matrícula. */
@Entity
@Table(name = "calificacion")
public class Calificacion {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "matricula_id")
    private Matricula matricula;

    @Column(nullable = false, length = 50)
    private String evaluacion;

    @Column(nullable = false, precision = 4, scale = 2)
    private BigDecimal nota;

    @Column(name = "registrada_en", nullable = false)
    private LocalDateTime registradaEn;

    protected Calificacion() {
    }

    public Calificacion(Matricula matricula, String evaluacion, BigDecimal nota) {
        this.matricula = matricula;
        this.evaluacion = evaluacion;
        this.nota = nota;
        this.registradaEn = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public Matricula getMatricula() { return matricula; }
    public String getEvaluacion() { return evaluacion; }
    public BigDecimal getNota() { return nota; }
    public LocalDateTime getRegistradaEn() { return registradaEn; }
}
