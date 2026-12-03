package pe.edu.unas.fiis.inscripciones.infrastructure.web.dto;

import java.util.List;
import java.util.Map;
import pe.edu.unas.fiis.inscripciones.application.ConsultarCatalogo.Catalogo;

public record CatalogoDto(Map<String, String> pase, List<PonenciaPublica> ponencias, List<TallerPublico> talleres) {

    public record PonenciaPublica(long id, String titulo, String expositor, String fecha) {}

    public record TallerPublico(long id, String titulo, String instructores, String fecha,
                                int cuposDisponibles, boolean agotado, Map<String, String> precios) {}

    public static CatalogoDto de(Catalogo c) {
        var pase = new java.util.LinkedHashMap<String, String>();
        c.pase().forEach((k, v) -> pase.put(k.name(), v.texto()));
        var ponencias = c.ponencias().stream()
                .map(p -> new PonenciaPublica(p.id(), p.titulo(), p.expositor(), p.fecha().toString())).toList();
        var talleres = c.talleres().stream().map(t -> new TallerPublico(t.id(), t.titulo(), t.instructores(),
                t.fecha().toString(), t.cuposDisponibles(), t.cuposDisponibles() == 0,
                Map.of("ESTUDIANTE", t.precioEstudiante().texto(), "PUBLICO_GENERAL", t.precioPublico().texto()))).toList();
        return new CatalogoDto(pase, ponencias, talleres);
    }
}
