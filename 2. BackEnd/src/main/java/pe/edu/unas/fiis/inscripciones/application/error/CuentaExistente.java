package pe.edu.unas.fiis.inscripciones.application.error;

public class CuentaExistente extends RuntimeException {
    public CuentaExistente() {
        super("Cuenta existente");
    }
}
