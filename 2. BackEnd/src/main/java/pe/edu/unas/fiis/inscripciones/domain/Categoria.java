package pe.edu.unas.fiis.inscripciones.domain;

public enum Categoria {
    ESTUDIANTE, PUBLICO_GENERAL;

    public static Categoria de(String valor) {
        if (valor != null) {
            for (Categoria c : values()) {
                if (c.name().equals(valor.trim())) return c;
            }
        }
        throw new DatosInvalidos("categoria", "Debe ser ESTUDIANTE o PUBLICO_GENERAL");
    }

    /** El código universitario es obligatorio solo para estudiantes y no se admite en público general. */
    public String validarCodigo(String codigo) {
        boolean vacio = codigo == null || codigo.isBlank();
        if (this == ESTUDIANTE) {
            if (vacio) throw new DatosInvalidos("codigoUniversitario", "Es obligatorio para estudiantes");
            String limpio = codigo.trim();
            // Formato de la demo (supuesto pendiente de confirmar con la FIIS): 4 a 20 alfanuméricos.
            if (!limpio.matches("[A-Za-z0-9]{4,20}")) {
                throw new DatosInvalidos("codigoUniversitario", "Formato no válido");
            }
            return limpio;
        }
        if (!vacio) throw new DatosInvalidos("codigoUniversitario", "No aplica para público general");
        return null;
    }
}
