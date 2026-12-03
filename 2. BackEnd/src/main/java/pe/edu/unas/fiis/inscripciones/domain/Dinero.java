package pe.edu.unas.fiis.inscripciones.domain;

import java.math.BigDecimal;
import java.math.RoundingMode;

/** Monto en soles, >= 0 y con dos decimales. */
public record Dinero(BigDecimal valor) {
    private static final BigDecimal MAXIMO = new BigDecimal("9999.99"); // numeric(6,2)

    public Dinero {
        if (valor == null || valor.signum() < 0 || valor.compareTo(MAXIMO) > 0) {
            throw new IllegalArgumentException("Monto fuera de rango");
        }
        valor = valor.setScale(2, RoundingMode.UNNECESSARY);
    }

    public static Dinero de(String campo, String texto) {
        BigDecimal v;
        try {
            v = new BigDecimal(texto == null ? "" : texto.trim());
        } catch (NumberFormatException e) {
            throw new DatosInvalidos(campo, "Debe ser un decimal con dos decimales, p. ej. 30.00");
        }
        if (v.signum() < 0) throw new DatosInvalidos(campo, "No puede ser negativo");
        if (v.scale() > 2) throw new DatosInvalidos(campo, "Máximo dos decimales");
        if (v.compareTo(MAXIMO) > 0) throw new DatosInvalidos(campo, "Supera el máximo permitido");
        return new Dinero(v);
    }

    public static Dinero de(BigDecimal v) {
        return new Dinero(v);
    }

    public Dinero mas(Dinero otro) {
        return new Dinero(valor.add(otro.valor));
    }

    public String texto() {
        return valor.toPlainString();
    }
}
