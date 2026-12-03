package pe.edu.unas.fiis.inscripciones.infrastructure.web.publico;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unas.fiis.inscripciones.application.RegistrarParticipante;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.RespuestaInscripcion;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.SolicitudInscripcion;

@RestController
public class InscripcionController {
    private final RegistrarParticipante registrar;

    public InscripcionController(RegistrarParticipante registrar) {
        this.registrar = registrar;
    }

    @PostMapping("/api/inscripciones")
    @ResponseStatus(HttpStatus.CREATED)
    public RespuestaInscripcion inscribir(@RequestBody SolicitudInscripcion s) {
        var r = registrar.ejecutar(new RegistrarParticipante.Comando(s.dni(), s.nombres(), s.correo(),
                s.categoria(), s.codigoUniversitario(), s.tallerId()));
        return new RespuestaInscripcion(r.inscripcionId(), r.monto().texto(), r.estado().name());
    }
}
