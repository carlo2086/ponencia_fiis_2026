# Backend · Inscripción y gestión de actividades del Ciclo FIIS 2026

Implementa la documentación de `1. Documentacion` (PRD, TRD, Esquema y Plan): API pública de catálogo e inscripción y API de gestión para el organizador. Java 21 · Spring Boot 3.5 · JDBC (`JdbcClient`) · Flyway · PostgreSQL · arquitectura en cebolla.

## Requisitos

- JDK 21 o superior (el proyecto compila con `release 21`).
- Maven 3.9+.
- PostgreSQL local (probado con 11.21; el TRD apunta a 17 y el esquema no usa nada posterior a la 10).

## Configuración local (`.env`)

Las credenciales viven en `.env` (ignorado por git). Spring lo importa con `spring.config.import`. Variables:

| Variable | Uso |
|---|---|
| `DB_URL`, `DB_USER`, `DB_PASSWORD` | Base de datos de desarrollo |
| `DB_URL_TEST` | Base **separada** para pruebas (se vacía en cada prueba) |
| `APP_CORS_ORIGINS` | Orígenes permitidos del frontend |
| `SESION_TIEMPO_INACTIVIDAD`, `SESION_COOKIE_SECURE` | Sesión del organizador (`false` solo en `http://localhost`) |
| `ADMIN_INICIAL_USUARIO`, `ADMIN_INICIAL_HASH` | Organizador inicial, sembrado por la migración V3 |

Copia `.env.example` a `.env` y complétalo. Crea las bases una vez:

```sql
CREATE DATABASE fiis_inscripciones;
CREATE DATABASE fiis_inscripciones_test;
```

**Hash del organizador (Argon2id):**

```bash
mvn -q compile dependency:build-classpath -Dmdep.outputFile=target/cp.txt
java -cp "target/classes;$(cat target/cp.txt)" pe.edu.unas.fiis.inscripciones.infrastructure.security.GenerarHash "<contraseña>"
```

(En Linux/macOS el separador del classpath es `:`). Pega el resultado en `ADMIN_INICIAL_HASH`. La migración V3 solo se ejecuta sobre una base nueva; para cambiar la contraseña después, actualiza `usuario_admin.hash_contrasena` o recrea la base.

## Ejecutar

```bash
mvn spring-boot:run        # http://localhost:8080
mvn test                   # unitarias, integración, concurrencia, seguridad y arquitectura
```

## API

Pública: `GET /api/catalogo`, `POST /api/inscripciones`.
Gestión (rol `ORGANIZADOR`, sesión + CSRF): `GET|POST|DELETE /api/admin/sesion`, `GET|POST /api/admin/{talleres|ponencias}`, `PUT /api/admin/{…}/{id}` (requiere `version`), `PATCH /api/admin/{…}/{id}/estado`.
Detalle de códigos y cuerpos en el TRD, secciones 5 y 10 del Esquema.

**CSRF para el frontend:** la API emite la cookie `XSRF-TOKEN` (legible por JS) en cada respuesta; el cliente debe reenviar su valor en la cabecera `X-XSRF-TOKEN` en `POST/PUT/PATCH/DELETE` de `/api/admin/**`, incluido el inicio de sesión. `GET /api/admin/sesion` devuelve 401 si no hay sesión (y sirve para obtener la cookie). Tras iniciar sesión el token rota: usar el nuevo.

## Notas de diseño y diferencias con la documentación

- **Transacciones:** `configuration/TransaccionConfig` envuelve cada caso de uso con un `TransactionInterceptor`; `application` no importa Spring. La auditoría se escribe dentro de la misma transacción.
- **Errores de dominio:** `DatosInvalidos` y `CuposMenoresQueInscritos` están en `domain` (no en `application.error`) porque el dominio los lanza y no puede depender de `application`. ArchUnit lo verifica.
- **Puerto `Pases`:** añadido para leer los precios del pase (tabla `pase`); lo usan `Tarifa` y el catálogo.
- **Acceso a datos:** los `UPDATE … RETURNING` devuelven la fila completa, lo que evita una segunda consulta; las causas de un `UPDATE` vacío se distinguen en la misma transacción.
- **Contraseñas:** Argon2id (requiere `bcprov`). Bloqueo por intentos con espera creciente (`app.seguridad.*`); la respuesta de error es uniforme (`CREDENCIALES_INVALIDAS`) y no revela bloqueos ni si el usuario existe.
- **Logs:** el manejador de errores registra solo la clase y el origen de la excepción, nunca su mensaje (puede citar valores personales).
- **Pruebas de integración sin Testcontainers:** el TRD prevé Testcontainers, pero el entorno no tiene Docker; las pruebas usan una base PostgreSQL local separada (`DB_URL_TEST`). El cambio a Testcontainers solo afecta a `PruebaIntegracion` y `application-test.yml`.
- **Datos semilla (`V2`):** los títulos de ponencias y talleres son marcadores de posición; el Anexo A de la guía no está en `1. Documentacion`. El taller «PROGRAMACIÓN DE RED - SDN» (30 cupos, 29 ocupados) es el de la demostración. Cámbialos desde el panel de gestión o editando V2 antes de la primera ejecución.
- **Permisos mínimos en BD:** en local se usa el usuario del `.env`. Los `GRANT` para un rol `app_inscripciones` (sin `DELETE`, auditoría solo `INSERT`) están como comentario al final de `V1`, listos para ensayo/producción.

## Pendiente (decisiones abiertas del TRD, sección 12)

Formato del código universitario (hoy 4–20 alfanuméricos), política de respuesta por cuenta existente en producción, rango de fechas válido, qué hacer con inscritos de un taller desactivado, e inicio de sesión institucional de la UNAS.
