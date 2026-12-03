package pe.edu.unas.fiis.inscripciones.domain;

public record Nombres(String valor) {
    public static Nombres de(String texto) {
        String limpio = texto == null ? "" : texto.trim();
        if (limpio.isEmpty() || limpio.length() > 100) {
            throw new DatosInvalidos("nombres", "Debe tener entre 1 y 100 caracteres");
        }
        return new Nombres(limpio);
    }
}
