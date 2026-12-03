# TRD · Inscripción y gestión de actividades del Ciclo FIIS 2026

| | |
|---|---|
| **Documento** | Technical Requirements Document |
| **Versión** | 1.1 (agrega gestión de ponencias y talleres) |
| **Relacionados** | [PRD](PRD_Inscripcion_Talleres_FIIS_2026.md) · [Esquema del backend](Esquema_Backend_Inscripcion_FIIS_2026.md) · [Plan de implementación](Plan_Implementacion_Inscripcion_FIIS_2026.md) |

---

## 1. Alcance técnico

Traduce el PRD a decisiones técnicas verificables: stack, arquitectura, concurrencia, seguridad, pruebas y entrega. Cubre dos superficies:

- **API pública** (sin sesión): catálogo e inscripción.
- **API de gestión** (sesión de organizador): alta, edición, desactivación y consulta de ponencias y talleres.

Entorno objetivo: **local y de ensayo** (sin conexión al sistema real).

## 2. Stack tecnológico

| Capa | Tecnología | Justificación |
|---|---|---|
| Lenguaje backend | Java 21 | LTS vigente; entorno habitual del expositor. |
| Framework | Spring Boot | Ecosistema maduro; el núcleo no depende de él. |
| Seguridad | Spring Security | Sesión, CSRF, hash de contraseñas y autorización por rol. |
| Acceso a datos | JDBC parametrizado (`JdbcClient`/`NamedParameterJdbcTemplate`) | Control explícito de `UPDATE … RETURNING`; sin ORM que oculte la concurrencia. |
| Base de datos | PostgreSQL 17 | Soporte oficial hasta noviembre de 2029; la demo no usa funciones de versiones posteriores. |
| Migraciones | Flyway | Versionadas y verificables en CI sobre base temporal. |
| Frontend | React + TypeScript | Tipado del contrato de la API. |
| Pruebas backend | JUnit 5, Testcontainers (PostgreSQL 17), ArchUnit | Concurrencia contra BD real y verificación de arquitectura. |
| Pruebas frontend | Vitest + Testing Library | Componentes y cliente de API. |
| CI/CD | GitHub Actions (u homólogo) | Compila, prueba, migra y publica artefacto versionado. |

## 3. Arquitectura

**Arquitectura en cebolla (onion):** las dependencias apuntan hacia el núcleo.

```mermaid
flowchart LR
    W["infrastructure.web<br/>Controladores públicos y de gestión + DTO"] --> A["application<br/>RegistrarParticipante<br/>ConsultarCatalogo<br/>GestionarTalleres · GestionarPonencias"]
    P["infrastructure.persistence<br/>JDBC"] --> A
    S["infrastructure.security<br/>Autenticación y roles"] --> A
    C["configuration<br/>Cableado + transacciones + seguridad"] --> W
    C --> P
    C --> S
    A --> D["domain<br/>Participante, Categoria, Tarifa,<br/>Taller, Ponencia, EstadoActividad"]
```

| Paquete | Responsabilidad | Restricción |
|---|---|---|
| `domain` | Entidades y reglas puras: categoría, correo normalizado, tarifa, **reglas de `Taller` y `Ponencia` (validación de campos, cupo ≥ ocupados, activar/desactivar)**. | Sin Spring, HTTP ni SQL. |
| `application` | Casos de uso: `RegistrarParticipante`, `ConsultarCatalogo`, **`GestionarTalleres`, `GestionarPonencias`** y puertos `Participantes`, `Talleres`, `Ponencias`, `Inscripciones`, **`Auditoria`**. | Dependencias por constructor. |
| `infrastructure.persistence` | Adaptadores JDBC; traducen violaciones de unicidad, `UPDATE` vacío y conflicto de versión a errores de negocio. | Sin reglas de negocio. |
| `infrastructure.web` | Controladores REST públicos (`/api/…`) y de gestión (`/api/admin/…`); traducen DTO↔comando y resultado↔HTTP. | Sin reglas de negocio. |
| `infrastructure.security` | Autenticación del organizador, contexto de usuario actual, `@PreAuthorize`. | Entrega al núcleo solo un `Actor` (identificador y rol). |
| `configuration` | Conecta adaptadores, transacciones y cadena de seguridad. | Único lugar que conoce Spring y el núcleo. |

**Verificación arquitectónica:** una prueba ArchUnit debe fallar si `domain` o `application` importan `org.springframework` o `java.sql`.

## 4. Concurrencia e integridad

### 4.1 Reservar un cupo (RF-04, RNF-07)

| Opción | Evaluación |
|---|---|
| Leer cupos y luego insertar | **Rechazada.** Ventana en la que dos solicitudes ven «1 disponible». |
| Bloqueo pesimista (`SELECT … FOR UPDATE`) | Válida, pero más pasos y más contención. |
| **`UPDATE taller SET ocupados = ocupados + 1 WHERE id = :id AND activo AND ocupados < cupos RETURNING id`** | **Elegida.** PostgreSQL bloquea la fila; la segunda solicitud reevalúa la condición y no devuelve filas. Incluye `activo`, de modo que un taller desactivado no admite reservas ni en carrera con la desactivación. |

Si el `UPDATE` no devuelve fila, se consulta el taller **en la misma transacción** para distinguir el motivo: inexistente → `TallerInexistente`; inactivo → `TallerInactivo`; activo con cupos agotados → `SinCupos`.

### 4.2 Editar un taller (RF-08, RNF-07)

```sql
UPDATE taller
   SET titulo = :titulo, instructores = :instructores, fecha = :fecha,
       cupos = :cupos, precio_estudiante = :pe, precio_publico = :pp,
       version = version + 1, actualizado_en = now()
 WHERE id = :id
   AND version = :version          -- bloqueo optimista
   AND ocupados <= :cupos          -- no bajar el cupo por debajo de los inscritos
RETURNING id, version;
```

Sin fila devuelta, una consulta posterior en la misma transacción decide la causa: no existe → 404; `version` distinta → 409 `VERSION_DESACTUALIZADA`; `ocupados > :cupos` → 409 `CUPOS_MENORES_QUE_INSCRITOS`. Como la comprobación de `ocupados` y la actualización ocurren en la misma sentencia, una inscripción simultánea no puede dejar `ocupados > cupos`; además el `CHECK` de la base lo impide como defensa final.

### 4.3 Desactivar o reactivar (RF-09)

```sql
UPDATE taller
   SET activo = :activo, version = version + 1, actualizado_en = now()
 WHERE id = :id
RETURNING ocupados, activo;
```

Es idempotente. Una inscripción que ya reservó cupo antes de la desactivación se conserva; una que llega después no encuentra el taller activo. Las ponencias usan la misma operación sin cupos.

### 4.4 Transacción de inscripción

Una sola transacción en `RegistrarParticipante`: validar → normalizar → verificar taller → insertar participante (puede fallar por unicidad) → reservar cupo → insertar inscripción con el monto calculado. Cualquier fallo revierte todo. Aislamiento `READ COMMITTED` (suficiente por la naturaleza atómica de los `UPDATE`).

### 4.5 Transacción de gestión

Cada caso de uso de gestión corre en una transacción que incluye la **escritura de auditoría**: si no se puede auditar, no se aplica el cambio.

## 5. Contrato de la API

### 5.1 Pública (sin sesión)

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/catalogo` | Ponencias y talleres **activos** con cupos disponibles y precios por categoría. |
| POST | `/api/inscripciones` | Registra al participante y, opcionalmente, reserva un taller. |

**Solicitud POST `/api/inscripciones`**

```json
{
  "dni": "00123456",
  "nombres": "Ana Demo",
  "correo": "ana@example.org",
  "categoria": "ESTUDIANTE",
  "codigoUniversitario": "DEMO0001",
  "tallerId": 4
}
```

| Código | Cuándo | Cuerpo |
|---|---|---|
| 201 | Inscripción creada | `{"inscripcionId": 1, "monto": "50.00", "estado": "PENDIENTE_DE_PAGO"}` |
| 400 | Datos inválidos | `{"codigo": "DATOS_INVALIDOS", "campos": [...]}` (sin eco de valores personales) |
| 404 | `tallerId` inexistente | `{"codigo": "TALLER_INEXISTENTE"}` |
| 409 | Duplicado | `{"codigo": "CUENTA_EXISTENTE"}` |
| 409 | Sin cupos | `{"codigo": "SIN_CUPOS"}` |
| 409 | Taller desactivado | `{"codigo": "TALLER_INACTIVO"}` |

### 5.2 Gestión (rol `ORGANIZADOR`)

| Método | Ruta | Descripción | Req. |
|---|---|---|---|
| POST | `/api/admin/sesion` | Inicia sesión. | RF-11 |
| DELETE | `/api/admin/sesion` | Cierra sesión. | RF-11 |
| GET | `/api/admin/talleres` | Lista talleres (activos e inactivos; filtros `?activo=`). | RF-10 |
| POST | `/api/admin/talleres` | Registra un taller. | RF-07 |
| PUT | `/api/admin/talleres/{id}` | Edita un taller (requiere `version`). | RF-08 |
| PATCH | `/api/admin/talleres/{id}/estado` | Desactiva o reactiva (`{"activo": false}`). | RF-09 |
| GET | `/api/admin/ponencias` | Lista ponencias (activas e inactivas). | RF-10 |
| POST | `/api/admin/ponencias` | Registra una ponencia. | RF-07 |
| PUT | `/api/admin/ponencias/{id}` | Edita una ponencia (requiere `version`). | RF-08 |
| PATCH | `/api/admin/ponencias/{id}/estado` | Desactiva o reactiva. | RF-09 |

**Alta de taller (POST `/api/admin/talleres`)**

```json
{
  "titulo": "PROGRAMACIÓN DE RED - SDN",
  "instructores": "Nombre Apellido",
  "fecha": "2026-12-02",
  "cupos": 30,
  "precioEstudiante": "30.00",
  "precioPublico": "40.00"
}
```

**Edición (PUT):** mismo cuerpo más `"version": 3`. **Estado (PATCH):** `{"activo": false, "version": 3}` (la versión es opcional en este endpoint, por ser idempotente).

**Alta de ponencia:** `{"titulo": "…", "expositor": "…", "fecha": "2026-12-01"}`.

| Código | Cuándo | Cuerpo |
|---|---|---|
| 200 | Edición o cambio de estado correcto | Actividad con `version`; en estado de taller incluye `inscritos`. |
| 201 | Alta correcta | Actividad creada con `id`, `activo: true`, `version: 0`. |
| 400 | Campos inválidos | `{"codigo": "DATOS_INVALIDOS", "campos": [{"campo": "cupos", "motivo": "…"}]}` |
| 401 | Sin sesión | `{"codigo": "NO_AUTENTICADO"}` |
| 403 | Sesión sin rol | `{"codigo": "SIN_PERMISO"}` |
| 404 | Actividad inexistente | `{"codigo": "ACTIVIDAD_INEXISTENTE"}` |
| 409 | Cupo menor que inscritos | `{"codigo": "CUPOS_MENORES_QUE_INSCRITOS", "inscritos": 12}` |
| 409 | Versión desactualizada | `{"codigo": "VERSION_DESACTUALIZADA"}` |

Los montos viajan como cadena decimal (`"50.00"`) para evitar errores de coma flotante. Los métodos que modifican estado exigen el token CSRF.

## 6. Validaciones

### 6.1 Inscripción

| Campo | Regla (servidor y cliente) |
|---|---|
| `dni` | Exactamente 8 dígitos ASCII, como texto. |
| `nombres` | 1–100 caracteres tras recortar espacios. |
| `correo` | Formato válido, ≤ 254 caracteres; se normaliza (trim + minúsculas). |
| `categoria` | `ESTUDIANTE` o `PUBLICO_GENERAL`. |
| `codigoUniversitario` | Obligatorio solo para `ESTUDIANTE`; formato de la demo (supuesto pendiente de confirmar). |
| `tallerId` | Opcional; si viene, debe existir y estar activo. |

### 6.2 Gestión

| Campo | Regla |
|---|---|
| `titulo` | 1–200 caracteres tras recortar espacios. |
| `instructores` / `expositor` | Taller: 1–300. Ponencia: 1–200. |
| `fecha` | Fecha válida (ISO-8601, `AAAA-MM-DD`). Dentro de las fechas del ciclo es una regla a confirmar con la FIIS. |
| `cupos` | Entero ≥ 1 y ≥ `ocupados` actuales (máximo razonable, p. ej. 1000). |
| `precioEstudiante`, `precioPublico` | Decimal ≥ 0 con dos decimales. |
| `version` | Obligatoria en `PUT`. |

La validación de campos vive en `domain` (constructores/fábricas que lanzan `DatosInvalidos`); el cliente replica las reglas solo para dar respuesta inmediata.

## 7. Seguridad y privacidad

| Requisito | Implementación |
|---|---|
| Ley N.° 29733 | Aviso de finalidad en el formulario; mínimo de datos. |
| Inyección SQL | Solo consultas parametrizadas. |
| Mínimo privilegio en BD | Usuario de la aplicación con permisos solo sobre sus tablas; `INSERT` en `auditoria_admin` sin `UPDATE` ni `DELETE`; migraciones con otro usuario. |
| Secretos | Variables de entorno / gestor de secretos; nunca en el repositorio. |
| Logs y auditoría | Sin nombres, correo, DNI, código universitario ni lectura cruda; la auditoría guarda datos de la actividad, no de participantes. |
| Errores | Mensajes genéricos; sin trazas ni SQL en respuestas. |
| Enumeración de cuentas | En producción responder sin confirmar si un DNI/correo existe; el 409 explícito es solo para la demo. |
| **Autenticación del organizador** | Usuario y contraseña con hash Argon2id (o BCrypt); sesión en cookie `HttpOnly`, `Secure`, `SameSite=Lax`; expiración por inactividad; límite de intentos con espera creciente; mensaje de error uniforme (no revelar si el usuario existe). |
| **Autorización** | Regla en el servidor: `/api/admin/**` exige rol `ORGANIZADOR`; `@PreAuthorize` en los controladores y prueba que recorre todas las rutas de gestión sin sesión (401) y con rol incorrecto (403). |
| **CSRF** | Token en `POST/PUT/PATCH/DELETE` de la gestión (patrón de doble envío o token sincronizado). |
| **Cuenta inicial** | Se crea por migración usando un hash tomado de variable de entorno; no hay contraseñas en el repositorio. |
| CORS / cabeceras | Origen del frontend permitido explícitamente; `Content-Security-Policy`, `X-Content-Type-Options`, `Referrer-Policy`. |
| Dependencias | Análisis de vulnerabilidades en CI. |

Decisión abierta: sustituir el inicio de sesión local por el proveedor de identidad institucional de la UNAS si existe.

## 8. Estrategia de pruebas

| Nivel | Qué prueba | Herramienta |
|---|---|---|
| Unitaria | Dominio (tarifa, normalización, reglas de `Taller`/`Ponencia`) y casos de uso con repositorios en memoria. | JUnit 5 |
| Integración | Adaptadores JDBC y migraciones contra PostgreSQL. | Testcontainers |
| **Concurrencia de inscripción (RF-04)** | Taller con 1 cupo; dos participantes distintos en simultáneo → un 201 y un 409 `SIN_CUPOS`; `ocupados = cupos`; una fila de inscripción; el rechazado no existe. | JUnit + `ExecutorService`/`CountDownLatch` |
| **Concurrencia de gestión (RNF-07)** | (a) Editar el cupo a un valor menor que los inscritos mientras se inscribe gente → nunca `ocupados > cupos`. (b) Desactivar mientras llegan inscripciones → ninguna se acepta después del cambio. (c) Dos ediciones con la misma `version` → una 200 y una 409. | JUnit + Testcontainers |
| Contrato API pública | Códigos y cuerpos de la sección 5.1. | MockMvc / REST Assured |
| **Contrato API de gestión** | Alta, edición, estado, listado; 400 por cada campo inválido; 404; 409 de ambos tipos. | MockMvc / REST Assured |
| **Seguridad de gestión** | Todas las rutas `/api/admin/**`: 401 sin sesión, 403 con rol incorrecto, 403 sin CSRF; inicio de sesión con credenciales erróneas; límite de intentos. | Spring Security Test |
| **Auditoría** | Cada operación de gestión deja una fila con usuario, acción y cambios; una operación fallida no deja cambios ni auditoría; la auditoría no contiene datos personales. | Integración |
| Frontend | Escáner de DNI, selector de categoría, estados del botón y mensajes; **panel: lista, formulario de alta/edición con errores por campo, confirmación de desactivación, manejo de 401/409**. | Vitest + Testing Library |
| Arquitectura | Dirección de dependencias. | ArchUnit |
| Posdespliegue | Versión activa, carga del catálogo, inscripción sintética en taller reservado para pruebas, inicio de sesión de organizador de ensayo y alta/desactivación de una actividad de prueba. | Script de humo |

**Independencia de las pruebas:** los casos se derivan de los criterios del PRD, no del código generado, para no reproducir una interpretación equivocada.

## 9. CI/CD

```mermaid
flowchart TD
    A["Push / Pull Request"] --> B["CI: compila Java y React"]
    B --> C["Pruebas unitarias, integración, concurrencia y seguridad"]
    C --> D["Migraciones sobre BD temporal"]
    D --> E["Análisis de dependencias"]
    E --> F{"¿Evidencia aprobada por el ingeniero?"}
    F -- "No" --> B
    F -- "Sí" --> G["CD: artefacto versionado a ensayo"]
    G --> H{"¿Pruebas posdespliegue?"}
    H -- "Sí" --> I["Registrar entrega y monitorear"]
    H -- "No" --> J["Detener y recuperar"]
```

## 10. Entornos y configuración

| Entorno | Uso | Datos |
|---|---|---|
| Local | Desarrollo y demostración en vivo. | Ficticios. |
| CI | Pruebas efímeras con PostgreSQL temporal. | Sintéticos. |
| Ensayo | Verificación posdespliegue. | Taller y organizador reservados para pruebas. |

Variables: `DB_URL`, `DB_USER`, `DB_PASSWORD`, `APP_CORS_ORIGINS`, `SPRING_PROFILES_ACTIVE`, **`ADMIN_INICIAL_USUARIO`, `ADMIN_INICIAL_HASH`**, `SESION_TIEMPO_INACTIVIDAD`.

## 11. Observabilidad

- Logs estructurados con identificador de solicitud y de usuario organizador (no datos personales de participantes).
- Métricas: solicitudes por código HTTP, latencia de `POST /api/inscripciones`, conteo de `SIN_CUPOS` y `TALLER_INACTIVO`, **intentos de inicio de sesión fallidos, operaciones de gestión por tipo**.
- Endpoint de salud y de versión activa (usado en las pruebas posdespliegue).

## 12. Decisiones abiertas

| # | Decisión | Responsable |
|---|---|---|
| 1 | Formato definitivo del código universitario. | FIIS |
| 2 | Política de respuesta ante cuenta existente en producción. | Ingeniero + FIIS |
| 3 | Expiración de reservas «pendiente de pago» (liberar cupo). | Fuera del alcance de la demo. |
| 4 | Inicio de sesión del organizador: local o proveedor institucional de la UNAS. | Ingeniero + FIIS |
| 5 | Qué hacer con los inscritos de un taller desactivado (aviso, traslado, reembolso). | FIIS |
| 6 | Rango de fechas válido para actividades del ciclo. | FIIS |
