# Esquema del backend · Inscripción y gestión de actividades del Ciclo FIIS 2026

Relacionados: [PRD](PRD_Inscripcion_Talleres_FIIS_2026.md) · [TRD](TRD_Inscripcion_Talleres_FIIS_2026.md) · [Plan de implementación](Plan_Implementacion_Inscripcion_FIIS_2026.md)

Versión 1.1: agrega registro, edición y desactivación de ponencias y talleres, acceso del organizador y auditoría. *Ponencia* corresponde a la tabla `conferencia`.

---

## 1. Estructura del proyecto

```text
inscripciones-fiis/
├── pom.xml
├── src/main/java/pe/edu/unas/fiis/inscripciones/
│   ├── InscripcionesApplication.java
│   ├── domain/
│   │   ├── Categoria.java               // ESTUDIANTE, PUBLICO_GENERAL
│   │   ├── CorreoNormalizado.java       // value object
│   │   ├── Dni.java                     // value object (8 dígitos ASCII)
│   │   ├── Participante.java
│   │   ├── Taller.java                  // reglas: cupos >= ocupados, activar/desactivar
│   │   ├── Ponencia.java                // reglas de campos y estado
│   │   ├── Actividad.java               // tipo y estado comunes (TALLER | PONENCIA)
│   │   ├── Tarifa.java                  // calcula el monto
│   │   ├── EstadoInscripcion.java       // PENDIENTE_DE_PAGO, PAGADA, ANULADA
│   │   └── Actor.java                   // quién ejecuta (id + rol), sin datos de Spring
│   ├── application/
│   │   ├── RegistrarParticipante.java
│   │   ├── ConsultarCatalogo.java
│   │   ├── gestion/
│   │   │   ├── GestionarTalleres.java   // crear, editar, cambiarEstado, listar
│   │   │   └── GestionarPonencias.java  // crear, editar, cambiarEstado, listar
│   │   ├── puerto/
│   │   │   ├── Participantes.java
│   │   │   ├── Talleres.java
│   │   │   ├── Ponencias.java
│   │   │   ├── Inscripciones.java
│   │   │   └── Auditoria.java
│   │   └── error/
│   │       ├── DatosInvalidos.java
│   │       ├── TallerInexistente.java
│   │       ├── ActividadInexistente.java
│   │       ├── CuentaExistente.java
│   │       ├── SinCupos.java
│   │       ├── TallerInactivo.java
│   │       ├── CuposMenoresQueInscritos.java
│   │       └── VersionDesactualizada.java
│   ├── infrastructure/
│   │   ├── persistence/
│   │   │   ├── ParticipantesJdbc.java
│   │   │   ├── TalleresJdbc.java
│   │   │   ├── PonenciasJdbc.java
│   │   │   ├── InscripcionesJdbc.java
│   │   │   └── AuditoriaJdbc.java
│   │   ├── security/
│   │   │   ├── SeguridadConfig.java      // cadena de filtros, CSRF, rutas /api/admin/**
│   │   │   ├── UsuarioAdminDetails.java
│   │   │   └── ActorActual.java          // convierte el usuario autenticado en Actor
│   │   └── web/
│   │       ├── publico/
│   │       │   ├── CatalogoController.java
│   │       │   └── InscripcionController.java
│   │       ├── admin/
│   │       │   ├── SesionController.java
│   │       │   ├── TalleresAdminController.java
│   │       │   └── PonenciasAdminController.java
│   │       ├── dto/ (SolicitudInscripcion, RespuestaInscripcion, CatalogoDto,
│   │       │         TallerRequest, PonenciaRequest, ActividadResponse, EstadoRequest)
│   │       └── ManejadorErrores.java     // errores de negocio → HTTP
│   └── configuration/
│       ├── BeansConfig.java
│       ├── TransaccionConfig.java        // envuelve cada caso de uso en transacción
│       └── CorsConfig.java
├── src/main/resources/
│   ├── application.yml
│   └── db/migration/
│       ├── V1__esquema_inicial.sql
│       ├── V2__datos_catalogo_demo.sql
│       └── V3__organizador_inicial.sql
└── src/test/java/…
    ├── domain/
    ├── application/            // casos de uso con repositorios en memoria
    ├── infrastructure/         // integración con Testcontainers
    ├── concurrencia/           // RF-04 y RNF-07
    ├── seguridad/              // 401 / 403 / CSRF en todas las rutas admin
    └── arquitectura/           // ArchUnit
```

## 2. Modelo de datos

```mermaid
erDiagram
    TALLER ||--o{ INSCRIPCION : "reserva (opcional)"
    PARTICIPANTE ||--|| INSCRIPCION : "tiene una"
    USUARIO_ADMIN ||--o{ AUDITORIA_ADMIN : "realiza"

    TALLER {
        bigint id PK
        varchar titulo
        varchar instructores
        date fecha
        int cupos
        int ocupados
        numeric precio_estudiante
        numeric precio_publico
        boolean activo
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    CONFERENCIA {
        bigint id PK
        varchar titulo
        varchar expositor
        date fecha
        boolean activo
        int version
        timestamptz creado_en
        timestamptz actualizado_en
    }
    PARTICIPANTE {
        bigint id PK
        varchar dni UK
        varchar nombres
        varchar correo_normalizado UK
        varchar categoria
        varchar codigo_universitario
    }
    INSCRIPCION {
        bigint id PK
        bigint participante_id FK, UK
        bigint taller_id FK "opcional"
        numeric monto
        varchar estado
        timestamptz creada_en
    }
    PASE {
        varchar categoria PK
        numeric precio
    }
    USUARIO_ADMIN {
        bigint id PK
        varchar usuario UK
        varchar hash_contrasena
        varchar rol
        boolean activo
        int intentos_fallidos
        timestamptz bloqueado_hasta
    }
    AUDITORIA_ADMIN {
        bigint id PK
        bigint usuario_id FK
        varchar accion
        varchar entidad
        bigint entidad_id
        jsonb antes
        jsonb despues
        timestamptz ocurrio_en
    }
```

## 3. Migración `V1__esquema_inicial.sql`

> Extiende el script de la guía con: `inscripcion` (para devolver `inscripcionId`, `monto` y `estado`), columnas `activo`/`version`/marcas de tiempo en `taller` y `conferencia`, y las tablas `usuario_admin` y `auditoria_admin`.

```sql
CREATE TABLE conferencia (
    id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo         varchar(200) NOT NULL CHECK (btrim(titulo) <> ''),
    expositor      varchar(200) NOT NULL CHECK (btrim(expositor) <> ''),
    fecha          date         NOT NULL,
    activo         boolean      NOT NULL DEFAULT true,
    version        integer      NOT NULL DEFAULT 0,
    creado_en      timestamptz  NOT NULL DEFAULT now(),
    actualizado_en timestamptz  NOT NULL DEFAULT now()
);

CREATE TABLE pase (
    categoria varchar(15)  PRIMARY KEY
              CHECK (categoria IN ('ESTUDIANTE', 'PUBLICO_GENERAL')),
    precio    numeric(6,2) NOT NULL CHECK (precio >= 0)
);

CREATE TABLE taller (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo            varchar(200) NOT NULL CHECK (btrim(titulo) <> ''),
    instructores      varchar(300) NOT NULL CHECK (btrim(instructores) <> ''),
    fecha             date         NOT NULL,
    cupos             integer      NOT NULL CHECK (cupos > 0),
    ocupados          integer      NOT NULL DEFAULT 0,
    precio_estudiante numeric(6,2) NOT NULL CHECK (precio_estudiante >= 0),
    precio_publico    numeric(6,2) NOT NULL CHECK (precio_publico >= 0),
    activo            boolean      NOT NULL DEFAULT true,
    version           integer      NOT NULL DEFAULT 0,
    creado_en         timestamptz  NOT NULL DEFAULT now(),
    actualizado_en    timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT ck_taller_cupos CHECK (ocupados BETWEEN 0 AND cupos)
);

CREATE TABLE participante (
    id                   bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    dni                  varchar(8)   NOT NULL CHECK (dni ~ '^[0-9]{8}$'),
    nombres              varchar(100) NOT NULL CHECK (btrim(nombres) <> ''),
    correo_normalizado   varchar(254) NOT NULL,
    categoria            varchar(15)  NOT NULL
                         CHECK (categoria IN ('ESTUDIANTE', 'PUBLICO_GENERAL')),
    codigo_universitario varchar(20),
    CONSTRAINT uq_participante_dni    UNIQUE (dni),
    CONSTRAINT uq_participante_correo UNIQUE (correo_normalizado),
    CONSTRAINT ck_codigo_estudiante
        CHECK ((categoria = 'ESTUDIANTE') = (codigo_universitario IS NOT NULL))
);

CREATE TABLE inscripcion (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    participante_id bigint       NOT NULL REFERENCES participante (id),
    taller_id       bigint       REFERENCES taller (id),
    monto           numeric(6,2) NOT NULL CHECK (monto >= 0),
    estado          varchar(20)  NOT NULL DEFAULT 'PENDIENTE_DE_PAGO'
                    CHECK (estado IN ('PENDIENTE_DE_PAGO', 'PAGADA', 'ANULADA')),
    creada_en       timestamptz  NOT NULL DEFAULT now(),
    CONSTRAINT uq_inscripcion_participante UNIQUE (participante_id)
);
CREATE INDEX ix_inscripcion_taller ON inscripcion (taller_id);

-- Gestión del catálogo
CREATE TABLE usuario_admin (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario           varchar(60)  NOT NULL,
    hash_contrasena   varchar(200) NOT NULL,          -- Argon2id o BCrypt; nunca texto plano
    rol               varchar(20)  NOT NULL DEFAULT 'ORGANIZADOR' CHECK (rol IN ('ORGANIZADOR')),
    activo            boolean      NOT NULL DEFAULT true,
    intentos_fallidos integer      NOT NULL DEFAULT 0,
    bloqueado_hasta   timestamptz,
    CONSTRAINT uq_usuario_admin UNIQUE (usuario)
);

CREATE TABLE auditoria_admin (
    id          bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    usuario_id  bigint      NOT NULL REFERENCES usuario_admin (id),
    accion      varchar(30) NOT NULL
                CHECK (accion IN ('CREAR', 'EDITAR', 'DESACTIVAR', 'REACTIVAR')),
    entidad     varchar(20) NOT NULL CHECK (entidad IN ('TALLER', 'PONENCIA')),
    entidad_id  bigint      NOT NULL,
    antes       jsonb,                                  -- solo campos de la actividad
    despues     jsonb,
    ocurrio_en  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ix_auditoria_entidad ON auditoria_admin (entidad, entidad_id, ocurrio_en);

-- Permisos del usuario de la aplicación (mínimo privilegio). El secreto NO va en el repositorio.
-- CREATE ROLE app_inscripciones LOGIN PASSWORD :'secreto';
-- GRANT SELECT, INSERT, UPDATE ON taller, conferencia TO app_inscripciones;   -- sin DELETE
-- GRANT SELECT ON pase TO app_inscripciones;
-- GRANT SELECT, INSERT ON participante, inscripcion TO app_inscripciones;
-- GRANT SELECT, UPDATE (intentos_fallidos, bloqueado_hasta) ON usuario_admin TO app_inscripciones;
-- GRANT SELECT, INSERT ON auditoria_admin TO app_inscripciones;               -- sin UPDATE ni DELETE
```

## 4. Migraciones de datos

**`V2__datos_catalogo_demo.sql`** (datos copiados del sitio oficial el 26 de noviembre de 2026; ver Anexo A de la guía; participantes ficticios):

```sql
INSERT INTO pase (categoria, precio) VALUES
  ('ESTUDIANTE', 20.00),
  ('PUBLICO_GENERAL', 30.00);

-- Seis ponencias y cuatro talleres: completar con los datos del Anexo A.
-- Después de esta carga, el catálogo se mantiene desde el panel de gestión.
-- Ejemplo de taller de ensayo con un solo cupo disponible (usado en la demostración):
INSERT INTO taller (titulo, instructores, fecha, cupos, ocupados, precio_estudiante, precio_publico)
VALUES ('PROGRAMACIÓN DE RED - SDN', '<instructores del Anexo A>', DATE '2026-12-01', 30, 29, 30.00, 40.00);
```

**`V3__organizador_inicial.sql`**: el hash se inyecta desde una variable de Flyway (`${admin_hash}`) tomada del entorno; el repositorio no contiene ninguna contraseña.

```sql
INSERT INTO usuario_admin (usuario, hash_contrasena, rol)
VALUES ('${admin_usuario}', '${admin_hash}', 'ORGANIZADOR');
```

## 5. Dominio de las actividades

```java
public final class Taller {
    private final Long id;
    private final Titulo titulo;            // 1..200
    private final Texto instructores;       // 1..300
    private final LocalDate fecha;
    private final int cupos;                // >= 1
    private final int ocupados;             // 0..cupos
    private final Dinero precioEstudiante;  // >= 0
    private final Dinero precioPublico;     // >= 0
    private final boolean activo;
    private final int version;

    public Taller conCambios(Edicion e) {
        if (e.cupos() < ocupados) throw new CuposMenoresQueInscritos(ocupados);
        return new Taller(id, e.titulo(), e.instructores(), e.fecha(), e.cupos(),
                          ocupados, e.precioEstudiante(), e.precioPublico(), activo, version);
    }
    public Taller desactivado() { return con(activo = false); }
    public Taller reactivado()  { return con(activo = true); }
    public boolean admiteReservas() { return activo && ocupados < cupos; }
}
```

`Ponencia` sigue el mismo patrón sin cupos ni precios. Las fábricas lanzan `DatosInvalidos` con la lista de campos incorrectos.

## 6. Puertos

```java
public interface Participantes {
    long insertar(Participante p);                 // lanza CuentaExistente
}

public interface Talleres {
    Optional<Taller> buscar(long id);
    List<Taller> listarActivosConDisponibilidad(); // catálogo público
    List<Taller> listarTodos(Filtro filtro);       // gestión (activos e inactivos)
    Taller crear(NuevoTaller nuevo);
    Taller actualizar(long id, int version, Edicion cambios);   // UPDATE … WHERE version AND ocupados <= cupos
    EstadoTaller cambiarEstado(long id, boolean activo);         // devuelve ocupados
    boolean reservarCupo(long id);                 // UPDATE … WHERE activo AND ocupados < cupos RETURNING id
}

public interface Ponencias {
    Optional<Ponencia> buscar(long id);
    List<Ponencia> listarActivas();
    List<Ponencia> listarTodas(Filtro filtro);
    Ponencia crear(NuevaPonencia nueva);
    Ponencia actualizar(long id, int version, EdicionPonencia cambios);
    void cambiarEstado(long id, boolean activo);
}

public interface Inscripciones {
    long crear(long participanteId, Long tallerId, Monto monto, EstadoInscripcion estado);
}

public interface Auditoria {
    void registrar(Actor actor, Accion accion, Entidad entidad, long entidadId,
                   Map<String, Object> antes, Map<String, Object> despues);
}
```

## 7. Casos de uso

### 7.1 Inscripción (con taller desactivable)

```java
public final class RegistrarParticipante {
    public Resultado ejecutar(Comando c) {
        var dni       = Dni.de(c.dni());
        var correo    = CorreoNormalizado.de(c.correo());
        var categoria = Categoria.de(c.categoria());
        var nombres   = Nombres.de(c.nombres());
        categoria.exigirCodigo(c.codigoUniversitario());

        Taller taller = null;
        if (c.tallerId() != null) {
            taller = talleres.buscar(c.tallerId()).orElseThrow(TallerInexistente::new);
            if (!taller.activo()) throw new TallerInactivo();
        }
        var monto = tarifa.calcular(categoria, taller);          // precios vigentes ahora

        long pid = participantes.insertar(new Participante(dni, nombres, correo, categoria, c.codigoUniversitario()));
        if (taller != null && !talleres.reservarCupo(taller.id())) {
            // el UPDATE no devolvió fila: se distingue el motivo dentro de la misma transacción
            throw talleres.buscar(taller.id()).map(t -> t.activo() ? new SinCupos() : new TallerInactivo())
                          .orElseGet(TallerInexistente::new);
        }
        long iid = inscripciones.crear(pid, taller == null ? null : taller.id(), monto, PENDIENTE_DE_PAGO);
        return new Resultado(iid, monto, PENDIENTE_DE_PAGO);
    }
}
```

### 7.2 Gestión de talleres

```java
public final class GestionarTalleres {
    public Taller crear(Actor actor, ComandoTaller c) {
        var nuevo = NuevoTaller.de(c);                           // valida campos; lanza DatosInvalidos
        var creado = talleres.crear(nuevo);
        auditoria.registrar(actor, CREAR, TALLER, creado.id(), null, creado.comoMapa());
        return creado;
    }

    public Taller editar(Actor actor, long id, int version, ComandoTaller c) {
        var antes = talleres.buscar(id).orElseThrow(ActividadInexistente::new);
        var edicion = Edicion.de(c);                             // valida campos
        antes.conCambios(edicion);                               // regla de dominio: cupos >= ocupados
        var despues = talleres.actualizar(id, version, edicion); // UPDATE atómico; lanza VersionDesactualizada
                                                                 // o CuposMenoresQueInscritos si cambió en carrera
        auditoria.registrar(actor, EDITAR, TALLER, id, antes.comoMapa(), despues.comoMapa());
        return despues;
    }

    public EstadoTaller cambiarEstado(Actor actor, long id, boolean activo) {
        talleres.buscar(id).orElseThrow(ActividadInexistente::new);
        var estado = talleres.cambiarEstado(id, activo);         // idempotente; devuelve inscritos
        auditoria.registrar(actor, activo ? REACTIVAR : DESACTIVAR, TALLER, id,
                            Map.of("activo", !activo), Map.of("activo", activo));
        return estado;
    }

    public List<Taller> listar(Filtro filtro) { return talleres.listarTodos(filtro); }
}
```

`GestionarPonencias` es equivalente. Cada método corre en **una transacción** que incluye la auditoría; si falla el registro de auditoría, no se aplica el cambio.

## 8. Adaptadores JDBC clave

**Reservar cupo** (solo taller activo y con cupos):

```java
public boolean reservarCupo(long tallerId) {
    var sql = """
        UPDATE taller
           SET ocupados = ocupados + 1
         WHERE id = :tallerId
           AND activo
           AND ocupados < cupos
        RETURNING id
        """;
    return jdbc.sql(sql).param("tallerId", tallerId).query(Long.class).optional().isPresent();
}
```

**Actualizar con bloqueo optimista y límite de cupo:**

```java
public Taller actualizar(long id, int version, Edicion e) {
    var sql = """
        UPDATE taller
           SET titulo = :titulo, instructores = :instructores, fecha = :fecha,
               cupos = :cupos, precio_estudiante = :pe, precio_publico = :pp,
               version = version + 1, actualizado_en = now()
         WHERE id = :id
           AND version = :version
           AND ocupados <= :cupos
        RETURNING id
        """;
    var fila = jdbc.sql(sql).paramSource(e).param("id", id).param("version", version)
                   .query(Long.class).optional();
    if (fila.isEmpty()) {
        var actual = buscar(id).orElseThrow(ActividadInexistente::new);
        if (actual.version() != version)  throw new VersionDesactualizada();
        throw new CuposMenoresQueInscritos(actual.ocupados());
    }
    return buscar(id).orElseThrow();
}
```

**Cambiar estado (idempotente):**

```java
public EstadoTaller cambiarEstado(long id, boolean activo) {
    var sql = """
        UPDATE taller
           SET activo = :activo, version = version + 1, actualizado_en = now()
         WHERE id = :id
        RETURNING ocupados, activo, version
        """;
    return jdbc.sql(sql).param("id", id).param("activo", activo)
               .query((rs, n) -> new EstadoTaller(rs.getInt("ocupados"), rs.getBoolean("activo"), rs.getInt("version")))
               .optional().orElseThrow(ActividadInexistente::new);
}
```

**Catálogo público** (solo actividades activas):

```sql
SELECT id, titulo, instructores, fecha, cupos - ocupados AS cupos_disponibles,
       precio_estudiante, precio_publico
  FROM taller
 WHERE activo
 ORDER BY fecha, id;
```

La traducción de `DuplicateKeyException` sobre `uq_participante_dni` o `uq_participante_correo` a `CuentaExistente` se mantiene en `ParticipantesJdbc`.

## 9. Seguridad del acceso del organizador

```java
@Configuration
class SeguridadConfig {
    @Bean SecurityFilterChain cadena(HttpSecurity http) throws Exception {
        return http
            .authorizeHttpRequests(a -> a
                .requestMatchers("/api/catalogo", "/api/inscripciones", "/actuator/health", "/actuator/info").permitAll()
                .requestMatchers("/api/admin/sesion").permitAll()          // inicio de sesión
                .requestMatchers("/api/admin/**").hasRole("ORGANIZADOR")
                .anyRequest().denyAll())
            .csrf(c -> c.csrfTokenRepository(CookieCsrfTokenRepository.withHttpOnlyFalse())
                        .ignoringRequestMatchers("/api/inscripciones"))     // público, sin sesión
            .sessionManagement(s -> s.sessionFixation().migrateSession())
            .exceptionHandling(e -> e
                .authenticationEntryPoint((req, res, ex) -> res.sendError(401))
                .accessDeniedHandler((req, res, ex) -> res.sendError(403)))
            .build();
    }
    @Bean PasswordEncoder encoder() { return Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8(); }
}
```

- Inicio de sesión: tras N intentos fallidos se fija `bloqueado_hasta` con espera creciente; la respuesta de error es uniforme.
- La cookie de sesión se configura con `HttpOnly`, `Secure` y `SameSite=Lax`; expira por inactividad.
- `ActorActual` convierte la autenticación en un `Actor(id, rol)`; el núcleo nunca importa Spring Security.

## 10. Mapeo de errores a HTTP (`ManejadorErrores`)

| Excepción de negocio | HTTP | `codigo` |
|---|---|---|
| `DatosInvalidos` | 400 | `DATOS_INVALIDOS` (con `campos`) |
| (sin sesión) | 401 | `NO_AUTENTICADO` |
| (rol insuficiente o sin CSRF) | 403 | `SIN_PERMISO` |
| `TallerInexistente` | 404 | `TALLER_INEXISTENTE` |
| `ActividadInexistente` | 404 | `ACTIVIDAD_INEXISTENTE` |
| `CuentaExistente` | 409 | `CUENTA_EXISTENTE` |
| `SinCupos` | 409 | `SIN_CUPOS` |
| `TallerInactivo` | 409 | `TALLER_INACTIVO` |
| `CuposMenoresQueInscritos` | 409 | `CUPOS_MENORES_QUE_INSCRITOS` (con `inscritos`) |
| `VersionDesactualizada` | 409 | `VERSION_DESACTUALIZADA` |
| Cualquier otra | 500 | `ERROR_INTERNO` (sin detalle ni datos personales) |

## 11. Configuración (`application.yml`)

```yaml
spring:
  datasource:
    url: ${DB_URL}
    username: ${DB_USER}
    password: ${DB_PASSWORD}           # nunca en el repositorio
  flyway:
    enabled: true
    placeholders:
      admin_usuario: ${ADMIN_INICIAL_USUARIO}
      admin_hash: ${ADMIN_INICIAL_HASH}
  session:
    timeout: ${SESION_TIEMPO_INACTIVIDAD:30m}
server:
  servlet:
    session:
      cookie:
        http-only: true
        secure: true
        same-site: lax
app:
  cors-origins: ${APP_CORS_ORIGINS:http://localhost:5173}
logging:
  level:
    root: INFO                          # sin datos personales en logs
management:
  endpoints:
    web:
      exposure:
        include: health,info
```

## 12. Respuestas de ejemplo

**Catálogo público (`GET /api/catalogo`)** — solo actividades activas:

```json
{
  "pase": { "ESTUDIANTE": "20.00", "PUBLICO_GENERAL": "30.00" },
  "ponencias": [
    { "id": 1, "titulo": "…", "expositor": "…", "fecha": "2026-12-01" }
  ],
  "talleres": [
    {
      "id": 4,
      "titulo": "PROGRAMACIÓN DE RED - SDN",
      "instructores": "…",
      "fecha": "2026-12-02",
      "cuposDisponibles": 1,
      "agotado": false,
      "precios": { "ESTUDIANTE": "30.00", "PUBLICO_GENERAL": "40.00" }
    }
  ]
}
```

**Listado de gestión (`GET /api/admin/talleres`)** — incluye inactivos, inscritos y versión:

```json
[
  {
    "id": 4, "titulo": "PROGRAMACIÓN DE RED - SDN", "instructores": "…", "fecha": "2026-12-02",
    "cupos": 30, "inscritos": 29, "activo": true, "version": 2,
    "precioEstudiante": "30.00", "precioPublico": "40.00"
  },
  {
    "id": 5, "titulo": "…", "instructores": "…", "fecha": "2026-12-03",
    "cupos": 25, "inscritos": 12, "activo": false, "version": 4,
    "precioEstudiante": "30.00", "precioPublico": "40.00"
  }
]
```

**Cupo menor que inscritos (409):**

```json
{ "codigo": "CUPOS_MENORES_QUE_INSCRITOS", "inscritos": 12 }
```

## 13. Pruebas de concurrencia y gestión (esqueletos)

**Inscripción: dos personas por el último cupo (RF-04)**

```java
@Test
void dosPersonasPorElUltimoCupo() throws Exception {
    long tallerId = crearTallerConCupos(1);
    var inicio = new CountDownLatch(1);
    var pool = Executors.newFixedThreadPool(2);
    Future<Integer> a = pool.submit(() -> { inicio.await(); return post(participanteA(tallerId)); });
    Future<Integer> b = pool.submit(() -> { inicio.await(); return post(participanteB(tallerId)); });
    inicio.countDown();

    assertThat(List.of(a.get(), b.get())).containsExactlyInAnyOrder(201, 409);
    assertThat(ocupados(tallerId)).isEqualTo(1);
    assertThat(filasInscripcion(tallerId)).isEqualTo(1);
    assertThat(participantesRechazadosPersistidos()).isZero();
}
```

**Edición del cupo mientras hay inscripciones (RNF-07)**

```java
@Test
void bajarCuposNuncaDejaOcupadosPorEncimaDelCupo() throws Exception {
    long tallerId = crearTallerConCupos(10);
    // 10 inscripciones simultáneas vs. una edición que fija cupos = 5
    var resultados = ejecutarEnParalelo(inscripcionesDe(10, tallerId), edicionCupos(tallerId, 5));
    assertThat(ocupados(tallerId)).isLessThanOrEqualTo(cupos(tallerId));
}
```

**Desactivar mientras llegan inscripciones**

```java
@Test
void tras_desactivar_ninguna_inscripcion_se_acepta() {
    long tallerId = crearTallerConCupos(5);
    patchEstado(tallerId, false);
    assertThat(post(participanteA(tallerId))).isEqualTo(409);       // TALLER_INACTIVO
    assertThat(catalogoPublico().talleres()).noneMatch(t -> t.id() == tallerId);
}
```

**Dos ediciones con la misma versión**

```java
@Test
void edicionConVersionVieja_devuelve409() {
    var t = crearTaller();
    assertThat(put(t.id(), t.version(), cambioA())).isEqualTo(200);
    assertThat(put(t.id(), t.version(), cambioB())).isEqualTo(409);  // VERSION_DESACTUALIZADA
}
```

**Seguridad de las rutas de gestión**

```java
@ParameterizedTest
@MethodSource("rutasAdmin")
void sinSesionDevuelve401(Ruta r) { assertThat(llamarSinSesion(r)).isEqualTo(401); }

@ParameterizedTest
@MethodSource("rutasAdmin")
void sinCsrfDevuelve403(Ruta r) { assertThat(llamarConSesionSinCsrf(r)).isEqualTo(403); }
```
