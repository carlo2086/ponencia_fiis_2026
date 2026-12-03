package pe.edu.unas.fiis.inscripciones.domain;

import java.util.ArrayList;
import java.util.List;

/** Campos incorrectos. Nunca incluye los valores recibidos (pueden ser datos personales). */
public class DatosInvalidos extends RuntimeException {

    public record Campo(String campo, String motivo) {}

    private final List<Campo> campos;

    public DatosInvalidos(List<Campo> campos) {
        super("Datos inválidos");
        this.campos = List.copyOf(campos);
    }

    public DatosInvalidos(String campo, String motivo) {
        this(List.of(new Campo(campo, motivo)));
    }

    public List<Campo> campos() {
        return campos;
    }

    /** Acumula errores de varios campos y lanza una sola excepción al final. */
    public static final class Acumulador {
        private final List<Campo> errores = new ArrayList<>();

        public void agregar(String campo, String motivo) {
            errores.add(new Campo(campo, motivo));
        }

        public boolean hayErrores() {
            return !errores.isEmpty();
        }

        public void lanzarSiHayErrores() {
            if (!errores.isEmpty()) throw new DatosInvalidos(errores);
        }
    }
}
