package pe.edu.unas.fiis.inscripciones.domain;

/** Ocho dígitos ASCII, como texto (conserva ceros iniciales). */
public record Dni(String valor) {
    public static Dni de(String texto) {
        if (texto == null || !texto.matches("[0-9]{8}")) {
            throw new DatosInvalidos("dni", "Debe tener exactamente 8 dígitos");
        }
        return new Dni(texto);
    }
}
