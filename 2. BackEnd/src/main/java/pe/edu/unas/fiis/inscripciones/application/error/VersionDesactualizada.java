package pe.edu.unas.fiis.inscripciones.application.error;

public class VersionDesactualizada extends RuntimeException {
    public VersionDesactualizada() {
        super("Versión desactualizada");
    }
}
