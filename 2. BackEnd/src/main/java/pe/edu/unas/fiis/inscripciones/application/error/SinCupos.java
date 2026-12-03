package pe.edu.unas.fiis.inscripciones.application.error;

public class SinCupos extends RuntimeException {
    public SinCupos() {
        super("Sin cupos");
    }
}
