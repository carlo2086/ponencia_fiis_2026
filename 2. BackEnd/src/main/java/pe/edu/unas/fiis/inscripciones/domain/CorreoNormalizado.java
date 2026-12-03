package pe.edu.unas.fiis.inscripciones.domain;

import java.util.Locale;
import java.util.regex.Pattern;

public record CorreoNormalizado(String valor) {
    private static final Pattern FORMATO =
            Pattern.compile("^[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(\\.[A-Za-z0-9-]+)*\\.[A-Za-z]{2,}$");

    public static CorreoNormalizado de(String texto) {
        String limpio = texto == null ? "" : texto.trim().toLowerCase(Locale.ROOT);
        if (limpio.isEmpty() || limpio.length() > 254 || !FORMATO.matcher(limpio).matches()) {
            throw new DatosInvalidos("correo", "Formato no válido");
        }
        return new CorreoNormalizado(limpio);
    }
}
