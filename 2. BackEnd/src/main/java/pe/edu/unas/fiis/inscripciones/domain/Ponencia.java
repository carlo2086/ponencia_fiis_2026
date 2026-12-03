package pe.edu.unas.fiis.inscripciones.domain;

import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.Map;

public record Ponencia(Long id, String titulo, String expositor, LocalDate fecha, boolean activo, int version) {

    public Ponencia conCambios(DatosPonencia e) {
        return new Ponencia(id, e.titulo(), e.expositor(), e.fecha(), activo, version);
    }

    public Map<String, Object> comoMapa() {
        var m = new LinkedHashMap<String, Object>();
        m.put("titulo", titulo);
        m.put("expositor", expositor);
        m.put("fecha", fecha.toString());
        m.put("activo", activo);
        return m;
    }
}
