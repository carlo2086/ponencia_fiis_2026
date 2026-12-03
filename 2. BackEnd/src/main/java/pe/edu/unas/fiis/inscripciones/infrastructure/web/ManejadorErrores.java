package pe.edu.unas.fiis.inscripciones.infrastructure.web;

import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.resource.NoResourceFoundException;
import org.springframework.web.HttpRequestMethodNotSupportedException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import pe.edu.unas.fiis.inscripciones.application.error.ActividadInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.CuentaExistente;
import pe.edu.unas.fiis.inscripciones.application.error.SinCupos;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInactivo;
import pe.edu.unas.fiis.inscripciones.application.error.TallerInexistente;
import pe.edu.unas.fiis.inscripciones.application.error.VersionDesactualizada;
import pe.edu.unas.fiis.inscripciones.domain.CuposMenoresQueInscritos;
import pe.edu.unas.fiis.inscripciones.domain.DatosInvalidos;

/** Errores de negocio → HTTP. Nunca devuelve trazas, SQL ni valores personales. */
@RestControllerAdvice
public class ManejadorErrores {
    private static final Logger log = LoggerFactory.getLogger(ManejadorErrores.class);

    private static ResponseEntity<Map<String, Object>> r(HttpStatus s, String codigo) {
        return ResponseEntity.status(s).body(Map.of("codigo", codigo));
    }

    @ExceptionHandler(DatosInvalidos.class)
    ResponseEntity<Map<String, Object>> datosInvalidos(DatosInvalidos e) {
        List<Map<String, String>> campos = e.campos().stream()
                .map(c -> Map.of("campo", c.campo(), "motivo", c.motivo())).toList();
        return ResponseEntity.badRequest().body(Map.of("codigo", "DATOS_INVALIDOS", "campos", campos));
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class,
            HttpMediaTypeNotSupportedException.class})
    ResponseEntity<Map<String, Object>> cuerpoInvalido(Exception e) {
        // El mensaje de Jackson puede citar el valor recibido: no se devuelve ni se registra.
        return ResponseEntity.badRequest().body(Map.of("codigo", "DATOS_INVALIDOS", "campos", List.of()));
    }

    @ExceptionHandler(TallerInexistente.class)
    ResponseEntity<Map<String, Object>> tallerInexistente(TallerInexistente e) { return r(HttpStatus.NOT_FOUND, "TALLER_INEXISTENTE"); }

    @ExceptionHandler(ActividadInexistente.class)
    ResponseEntity<Map<String, Object>> actividadInexistente(ActividadInexistente e) { return r(HttpStatus.NOT_FOUND, "ACTIVIDAD_INEXISTENTE"); }

    @ExceptionHandler(NoResourceFoundException.class)
    ResponseEntity<Map<String, Object>> noEncontrado(NoResourceFoundException e) { return r(HttpStatus.NOT_FOUND, "NO_ENCONTRADO"); }

    @ExceptionHandler(HttpRequestMethodNotSupportedException.class)
    ResponseEntity<Map<String, Object>> metodo(HttpRequestMethodNotSupportedException e) { return r(HttpStatus.METHOD_NOT_ALLOWED, "METODO_NO_PERMITIDO"); }

    @ExceptionHandler(CuentaExistente.class)
    ResponseEntity<Map<String, Object>> cuentaExistente(CuentaExistente e) { return r(HttpStatus.CONFLICT, "CUENTA_EXISTENTE"); }

    @ExceptionHandler(SinCupos.class)
    ResponseEntity<Map<String, Object>> sinCupos(SinCupos e) { return r(HttpStatus.CONFLICT, "SIN_CUPOS"); }

    @ExceptionHandler(TallerInactivo.class)
    ResponseEntity<Map<String, Object>> tallerInactivo(TallerInactivo e) { return r(HttpStatus.CONFLICT, "TALLER_INACTIVO"); }

    @ExceptionHandler(VersionDesactualizada.class)
    ResponseEntity<Map<String, Object>> version(VersionDesactualizada e) { return r(HttpStatus.CONFLICT, "VERSION_DESACTUALIZADA"); }

    @ExceptionHandler(CuposMenoresQueInscritos.class)
    ResponseEntity<Map<String, Object>> cupos(CuposMenoresQueInscritos e) {
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(Map.of("codigo", "CUPOS_MENORES_QUE_INSCRITOS", "inscritos", e.inscritos()));
    }

    /** La autorización por método debe llegar como 403, no como 500. */
    @ExceptionHandler(AccessDeniedException.class)
    ResponseEntity<Map<String, Object>> sinPermiso(AccessDeniedException e) { return r(HttpStatus.FORBIDDEN, "SIN_PERMISO"); }

    @ExceptionHandler(Exception.class)
    ResponseEntity<Map<String, Object>> otro(Exception e) {
        // Solo la clase: el mensaje de una excepción JDBC puede contener valores personales.
        var origen = e.getStackTrace().length > 0 ? e.getStackTrace()[0].toString() : "?";
        log.error("Error interno: {} en {}", e.getClass().getName(), origen);
        return r(HttpStatus.INTERNAL_SERVER_ERROR, "ERROR_INTERNO");
    }
}
