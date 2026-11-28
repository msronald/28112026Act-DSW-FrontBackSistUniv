package pe.edu.unmsm.sistuniv.common.error;

/** La operación choca con datos existentes, por ejemplo un email duplicado (HTTP 409). */
public class ConflictoException extends RuntimeException {

    public ConflictoException(String mensaje) {
        super(mensaje);
    }
}
