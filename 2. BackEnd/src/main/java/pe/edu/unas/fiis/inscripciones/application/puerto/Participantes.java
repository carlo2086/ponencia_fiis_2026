package pe.edu.unas.fiis.inscripciones.application.puerto;

import pe.edu.unas.fiis.inscripciones.domain.Participante;

public interface Participantes {
    /** @throws pe.edu.unas.fiis.inscripciones.application.error.CuentaExistente si el DNI o el correo ya existen */
    long insertar(Participante p);
}
