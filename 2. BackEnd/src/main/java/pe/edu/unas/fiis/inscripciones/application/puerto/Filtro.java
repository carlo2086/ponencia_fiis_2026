package pe.edu.unas.fiis.inscripciones.application.puerto;

/** Filtro de listados de gestión: {@code activo == null} significa todas. */
public record Filtro(Boolean activo) {
    public static final Filtro TODAS = new Filtro(null);
}
