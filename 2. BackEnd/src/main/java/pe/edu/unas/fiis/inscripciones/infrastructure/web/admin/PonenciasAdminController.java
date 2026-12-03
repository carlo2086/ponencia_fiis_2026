package pe.edu.unas.fiis.inscripciones.infrastructure.web.admin;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarPonencias;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.infrastructure.security.ActorActual;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.EstadoRequest;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.PonenciaRequest;
import pe.edu.unas.fiis.inscripciones.infrastructure.web.dto.PonenciaResponse;

@RestController
@RequestMapping("/api/admin/ponencias")
@PreAuthorize("hasRole('ORGANIZADOR')")
public class PonenciasAdminController {
    private final GestionarPonencias gestionar;

    public PonenciasAdminController(GestionarPonencias gestionar) {
        this.gestionar = gestionar;
    }

    @GetMapping
    public List<PonenciaResponse> listar(@RequestParam(required = false) Boolean activo) {
        return gestionar.listar(new Filtro(activo)).stream().map(PonenciaResponse::de).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public PonenciaResponse crear(@RequestBody PonenciaRequest r) {
        return PonenciaResponse.de(gestionar.crear(ActorActual.actual(), r.comando()));
    }

    @PutMapping("/{id}")
    public PonenciaResponse editar(@PathVariable long id, @RequestBody PonenciaRequest r) {
        return PonenciaResponse.de(gestionar.editar(ActorActual.actual(), id, r.version(), r.comando()));
    }

    @PatchMapping("/{id}/estado")
    public PonenciaResponse estado(@PathVariable long id, @RequestBody EstadoRequest r) {
        return PonenciaResponse.de(gestionar.cambiarEstado(ActorActual.actual(), id, r.activo(), r.version()));
    }
}
