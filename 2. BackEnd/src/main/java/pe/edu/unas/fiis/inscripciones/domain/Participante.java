package pe.edu.unas.fiis.inscripciones.domain;

public record Participante(Dni dni, Nombres nombres, CorreoNormalizado correo,
                           Categoria categoria, String codigoUniversitario) {}
