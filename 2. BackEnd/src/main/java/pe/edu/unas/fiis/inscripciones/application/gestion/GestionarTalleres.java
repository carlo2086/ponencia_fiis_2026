package pe.edu.unas.fiis.inscripciones.application.gestion;

import java.util.List;
import java.util.Map;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria.Accion;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria.Entidad;
import pe.edu.unas.fiis.inscripciones.application.puerto.Filtro;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.domain.Actor;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;
import pe.edu.unas.fiis.inscripciones.domain.DatosTaller;
import pe.edu.unas.fiis.inscripciones.domain.Taller;

/** Cada método corre en una transacción que incluye la auditoría (la pone la configuración). */
public class GestionarTalleres {

    public record ComandoTaller(String titulo, String instructores, String fecha, Integer cupos,
                                String precioEstudiante, String precioPublico) {
        DatosTaller validar() {
            return DatosTaller.de(titulo, instructores, fecha, cupos, precioEstudiante, precioPublico);
        }
    }

    private final Talleres talleres;
    private final Auditoria auditoria;

    public GestionarTalleres(Talleres talleres, Auditoria auditoria) {
        this.talleres = talleres;
        this.auditoria = auditoria;
    }

    public Taller crear(Actor actor, ComandoTaller c) {
        var creado = talleres.crear(c.validar());
        auditoria.registrar(actor, Accion.CREAR, Entidad.TALLER, creado.id(), null, creado.comoMapa());
        return creado;
    }

    public Taller editar(Actor actor, long id, Integer version, ComandoTaller c) {
        if (version == null) throw new DatosInvalidos("version", "Es obligatoria");
        var edicion = c.validar();
        var antes = talleres.buscar(id).orElseThrow(ActividadInexistente::new);
        antes.conCambios(edicion);                                  // regla de dominio: cupos >= ocupados
        var despues = talleres.actualizar(id, version, edicion);    // UPDATE atómico
        auditoria.registrar(actor, Accion.EDITAR, Entidad.TALLER, id, antes.comoMapa(), despues.comoMapa());
        return despues;
    }

    public Taller cambiarEstado(Actor actor, long id, Boolean activo, Integer version) {
        if (activo == null) throw new DatosInvalidos("activo", "Es obligatorio");
        var antes = talleres.buscar(id).orElseThrow(ActividadInexistente::new);
        var estado = talleres.cambiarEstado(id, activo, version);   // idempotente
        auditoria.registrar(actor, activo ? Accion.REACTIVAR : Accion.DESACTIVAR, Entidad.TALLER, id,
                Map.of("activo", antes.activo()), Map.of("activo", activo));
        return estado;
    }

    public List<Taller> listar(Filtro filtro) {
        return talleres.listarTodos(filtro);
    }
}
