package pe.edu.unas.fiis.inscripciones.domain;

import java.time.LocalDate;

public record DatosPonencia(String titulo, String expositor, LocalDate fecha) {

    public static DatosPonencia de(String titulo, String expositor, String fecha) {
        var err = new DatosInvalidos.Acumulador();
        String t = DatosTaller.Texto.validar(err, "titulo", titulo, 200);
        String e = DatosTaller.Texto.validar(err, "expositor", expositor, 200);
        LocalDate f = DatosTaller.Texto.fecha(err, fecha);
        err.lanzarSiHayErrores();
        return new DatosPonencia(t, e, f);
    }
}
