package pe.edu.unas.fiis.inscripciones.application.gestion;

import java.util.List;
import java.util.Map;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria.Accion;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria.Entidad;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.domain.Actor;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;
import pe.edu.unas.fiis.inscripciones.domain.DatosPonencia;
import pe.edu.unas.fiis.inscripciones.domain.Ponencia;

public class GestionarPonencias {

    public record ComandoPonencia(String titulo, String expositor, String fecha) {
        DatosPonencia validar() {
            return DatosPonencia.de(titulo, expositor, fecha);
        }
    }

    private final Ponencias ponencias;
    private final Auditoria auditoria;

    public GestionarPonencias(Ponencias ponencias, Auditoria auditoria) {
        this.ponencias = ponencias;
        this.auditoria = auditoria;
    }

    public Ponencia crear(Actor actor, ComandoPonencia c) {
        var creada = ponencias.crear(c.validar());
        auditoria.registrar(actor, Accion.CREAR, Entidad.PONENCIA, creada.id(), null, creada.comoMapa());
        return creada;
    }

    public Ponencia editar(Actor actor, long id, Integer version, ComandoPonencia c) {
        if (version == null) throw new DatosInvalidos("version", "Es obligatoria");
        var edicion = c.validar();
        var antes = ponencias.buscar(id).orElseThrow(ActividadInexistente::new);
        var despues = ponencias.actualizar(id, version, edicion);
        auditoria.registrar(actor, Accion.EDITAR, Entidad.PONENCIA, id, antes.comoMapa(), despues.comoMapa());
        return despues;
    }

    public Ponencia cambiarEstado(Actor actor, long id, Boolean activo, Integer version) {
        if (activo == null) throw new DatosInvalidos("activo", "Es obligatorio");
        var antes = ponencias.buscar(id).orElseThrow(ActividadInexistente::new);
        var estado = ponencias.cambiarEstado(id, activo, version);
        auditoria.registrar(actor, activo ? Accion.REACTIVAR : Accion.DESACTIVAR, Entidad.PONENCIA, id,
                Map.of("activo", antes.activo()), Map.of("activo", activo));
        return estado;
    }

    public List<Ponencia> listar(Filtro filtro) {
        return ponencias.listarTodas(filtro);
    }
}
