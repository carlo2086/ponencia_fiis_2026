package pe.edu.unas.fiis.inscripciones.domain;

public class CuposMenoresQueInscritos extends RuntimeException {
    private final int inscritos;

    public CuposMenoresQueInscritos(int inscritos) {
        super("El cupo no puede ser menor que los inscritos");
        this.inscritos = inscritos;
    }

    public int inscritos() {
        return inscritos;
    }
}
