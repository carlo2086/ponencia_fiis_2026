package pe.edu.unas.fiis.inscripciones.domain;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

public record Taller(Long id, String titulo, String instructores, LocalDate fecha, int cupos, int ocupados,
                     Dinero precioEstudiante, Dinero precioPublico, boolean activo, int version) {

    public Taller {
        if (ocupados < 0 || ocupados > cupos) throw new IllegalStateException("ocupados fuera de rango");
    }

    /** Regla de dominio: el nuevo cupo no puede ser menor que los inscritos. */
    public Taller conCambios(DatosTaller e) {
        if (e.cupos() < ocupados) throw new CuposMenoresQueInscritos(ocupados);
        return new Taller(id, e.titulo(), e.instructores(), e.fecha(), e.cupos(), ocupados,
                e.precioEstudiante(), e.precioPublico(), activo, version);
    }

    public Taller desactivado() {
        return new Taller(id, titulo, instructores, fecha, cupos, ocupados, precioEstudiante, precioPublico, false, version);
    }

    public Taller reactivado() {
        return new Taller(id, titulo, instructores, fecha, cupos, ocupados, precioEstudiante, precioPublico, true, version);
    }

    public boolean admiteReservas() {
        return activo && ocupados < cupos;
    }

    public int cuposDisponibles() {
        return cupos - ocupados;
    }

    public Dinero precioPara(Categoria categoria) {
        return categoria == Categoria.ESTUDIANTE ? precioEstudiante : precioPublico;
    }

    /** Solo campos de la actividad (sin datos personales). */
    public Map<String, Object> comoMapa() {
        var m = new LinkedHashMap<String, Object>();
        m.put("titulo", titulo);
        m.put("instructores", instructores);
        m.put("fecha", fecha.toString());
        m.put("cupos", cupos);
        m.put("precioEstudiante", precioEstudiante.texto());
        m.put("precioPublico", precioPublico.texto());
        m.put("activo", activo);
        return m;
    }
}
