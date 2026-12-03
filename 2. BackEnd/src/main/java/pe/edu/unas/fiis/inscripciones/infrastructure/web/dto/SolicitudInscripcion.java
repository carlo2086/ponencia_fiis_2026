package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

/** Sin precio ni monto: los calcula el servidor. */
public record SolicitudInscripcion(String dni, String nombres, String correo, String categoria,
                                   String codigoUniversitario, Long tallerId) {}
