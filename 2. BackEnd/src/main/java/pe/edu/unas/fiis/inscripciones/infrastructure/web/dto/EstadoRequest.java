package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

/** {@code version} es opcional: la operación es idempotente. */
public record EstadoRequest(Boolean activo, Integer version) {}
