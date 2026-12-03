package pe.edu.unas.fiis.inscripciones.configuration;

import org.springframework.aop.framework.ProxyFactory;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.interceptor.MatchAlwaysTransactionAttributeSource;
import org.springframework.transaction.interceptor.TransactionInterceptor;
import pe.edu.unas.fiis.inscripciones.application.ConsultarCatalogo;
import pe.edu.unas.fiis.inscripciones.application.RegistrarParticipante;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarPonencias;
import pe.edu.unas.fiis.inscripciones.application.gestion.GestionarTalleres;
import pe.edu.unas.fiis.inscripciones.application.puerto.Auditoria;
import pe.edu.unas.fiis.inscripciones.application.puerto.Inscripciones;
import pe.edu.unas.fiis.inscripciones.application.puerto.Participantes;
import pe.edu.unas.fiis.inscripciones.application.puerto.Pases;
import pe.edu.unas.fiis.inscripciones.application.puerto.Ponencias;
import pe.edu.unas.fiis.inscripciones.application.puerto.Talleres;

/**
 * Frontera de la transacción: cada método de cada caso de uso corre en una transacción
 * (READ COMMITTED, el aislamiento por defecto de PostgreSQL). La capa application no conoce Spring;
 * la gestión incluye la auditoría dentro de la misma transacción: si falla, no se aplica el cambio.
 */
@Configuration
public class TransaccionConfig {

    @SuppressWarnings("unchecked")
    private static <T> T transaccional(T objetivo, PlatformTransactionManager tm) {
        var fabrica = new ProxyFactory(objetivo);
        fabrica.setProxyTargetClass(true);
        fabrica.addAdvice(new TransactionInterceptor(tm, new MatchAlwaysTransactionAttributeSource()));
        return (T) fabrica.getProxy();
    }

    @Bean
    RegistrarParticipante registrarParticipante(Participantes participantes, Talleres talleres,
                                                Inscripciones inscripciones, Pases pases, PlatformTransactionManager tm) {
        return transaccional(new RegistrarParticipante(participantes, talleres, inscripciones, pases), tm);
    }

    @Bean
    ConsultarCatalogo consultarCatalogo(Pases pases, Ponencias ponencias, Talleres talleres, PlatformTransactionManager tm) {
        return transaccional(new ConsultarCatalogo(pases, ponencias, talleres), tm);
    }

    @Bean
    GestionarTalleres gestionarTalleres(Talleres talleres, Auditoria auditoria, PlatformTransactionManager tm) {
        return transaccional(new GestionarTalleres(talleres, auditoria), tm);
    }

    @Bean
    GestionarPonencias gestionarPonencias(Ponencias ponencias, Auditoria auditoria, PlatformTransactionManager tm) {
        return transaccional(new GestionarPonencias(ponencias, auditoria), tm);
    }
}
