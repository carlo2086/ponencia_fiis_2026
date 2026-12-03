package pe.edu.unas.fiis.inscripciones.application.error;

public class TallerInexistente extends RuntimeException {
    public TallerInexistente() {
        super("El taller no existe");
    }
}
