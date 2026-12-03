package pe.edu.unas.fiis.inscripciones.configuration;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.simple.JdbcClient;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.application.puerto.Inscripciones;
import pe.edu.unas.fiis.inscripciones.application.puerto.Participantes;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.AuditoriaJdbc;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.InscripcionesJdbc;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.ParticipantesJdbc;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.PasesJdbc;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.PonenciasJdbc;
import pe.edu.unas.fiis.inscripciones.infrastructure.persistence.TalleresJdbc;

/** Adaptadores de persistencia como beans. Único lugar (con TransaccionConfig) que une Spring y el núcleo. */
@Configuration
public class BeansConfig {
    @Bean Participantes participantes(JdbcClient jdbc) { return new ParticipantesJdbc(jdbc); }
    @Bean Talleres talleres(JdbcClient jdbc) { return new TalleresJdbc(jdbc); }
    @Bean Ponencias ponencias(JdbcClient jdbc) { return new PonenciasJdbc(jdbc); }
    @Bean Inscripciones inscripciones(JdbcClient jdbc) { return new InscripcionesJdbc(jdbc); }
    @Bean Pases pases(JdbcClient jdbc) { return new PasesJdbc(jdbc); }
    @Bean Auditoria auditoria(JdbcClient jdbc, ObjectMapper json) { return new AuditoriaJdbc(jdbc, json); }
}
