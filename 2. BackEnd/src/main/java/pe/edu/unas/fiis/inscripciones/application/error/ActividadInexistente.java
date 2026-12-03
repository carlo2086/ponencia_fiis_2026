package pe.edu.unas.fiis.inscripciones.application.error;

public class ActividadInexistente extends RuntimeException {
    public ActividadInexistente() {
        super("La actividad no existe");
    }
}
