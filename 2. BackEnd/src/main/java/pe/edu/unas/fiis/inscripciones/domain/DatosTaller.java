package pe.edu.unas.fiis.inscripciones.domain;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

/** Campos editables de un taller, ya validados. Sirve para alta y edición. */
public record DatosTaller(String titulo, String instructores, LocalDate fecha, int cupos,
                          Dinero precioEstudiante, Dinero precioPublico) {

    public static final int CUPOS_MAXIMO = 1000;

    public static DatosTaller de(String titulo, String instructores, String fecha, Integer cupos,
                                 String precioEstudiante, String precioPublico) {
        var err = new DatosInvalidos.Acumulador();
        String t = Texto.validar(err, "titulo", titulo, 200);
        String i = Texto.validar(err, "instructores", instructores, 300);
        LocalDate f = Texto.fecha(err, fecha);
        int c = 0;
        if (cupos == null || cupos < 1 || cupos > CUPOS_MAXIMO) {
            err.agregar("cupos", "Debe ser un entero entre 1 y " + CUPOS_MAXIMO);
        } else {
            c = cupos;
        }
        Dinero pe = precio(err, "precioEstudiante", precioEstudiante);
        Dinero pp = precio(err, "precioPublico", precioPublico);
        err.lanzarSiHayErrores();
        return new DatosTaller(t, i, f, c, pe, pp);
    }

    private static Dinero precio(DatosInvalidos.Acumulador err, String campo, String texto) {
        try {
            return Dinero.de(campo, texto);
        } catch (DatosInvalidos e) {
            e.campos().forEach(x -> err.agregar(x.campo(), x.motivo()));
            return null;
        }
    }

    /** Utilidades de texto y fecha compartidas con DatosPonencia. */
    static final class Texto {
        private Texto() {}

        static String validar(DatosInvalidos.Acumulador err, String campo, String valor, int max) {
            String limpio = valor == null ? "" : valor.trim();
            if (limpio.isEmpty() || limpio.length() > max) {
                err.agregar(campo, "Debe tener entre 1 y " + max + " caracteres");
            }
            return limpio;
        }

        static LocalDate fecha(DatosInvalidos.Acumulador err, String valor) {
            if (valor == null || valor.isBlank()) {
                err.agregar("fecha", "Es obligatoria");
                return null;
            }
            try {
                return LocalDate.parse(valor.trim());
            } catch (DateTimeParseException e) {
                err.agregar("fecha", "Formato AAAA-MM-DD no válido");
                return null;
            }
        }
    }
}
