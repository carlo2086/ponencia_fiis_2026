package pe.edu.unas.fiis.inscripciones.application.error;

public class TallerInactivo extends RuntimeException {
    public TallerInactivo() {
        super("Taller inactivo");
    }
}
