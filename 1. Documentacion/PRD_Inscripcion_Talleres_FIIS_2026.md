# PRD · Inscripción y gestión de actividades del Ciclo FIIS 2026

| | |
|---|---|
| **Producto** | Módulo de inscripción (etapa 1 «Regístrate») y de **gestión de ponencias y talleres** del VIII Ciclo FIIS 2026 · UNAS |
| **Versión** | 1.1 (agrega el alcance de gestión de actividades) |
| **Contexto** | Demostración de la ponencia «El rol del ingeniero de software en la era de la inteligencia artificial» |
| **Documentos relacionados** | [TRD](TRD_Inscripcion_Talleres_FIIS_2026.md) · [Esquema del backend](Esquema_Backend_Inscripcion_FIIS_2026.md) · [Plan de implementación](Plan_Implementacion_Inscripcion_FIIS_2026.md) |

**Glosario.** *Ponencia* es lo que el sitio oficial llama *conferencia*: una charla incluida en el pase de dos días, sin cupo por persona. *Taller* es una actividad con cupo limitado y precio propio. *Actividad* nombra a ambas. *Organizador* es la persona de la FIIS autorizada para gestionar el catálogo.

---

## 1. Resumen

El Ciclo FIIS 2026 ofrece ponencias (incluidas en un pase de dos días) y talleres con cupos limitados. Este producto tiene dos partes:

1. **Inscripción pública.** El participante crea su cuenta y reserva un taller sin cuentas duplicadas y **sin vender más cupos de los que existen**.
2. **Gestión del catálogo.** El organizador **registra, edita y desactiva** ponencias y talleres, de modo que el catálogo que ve el público siempre refleje lo que realmente se ofrece.

## 2. Problema y objetivos

**Problema.**
- Si dos personas ven «1 disponible» y confirman a la vez, un sistema ingenuo (consultar y luego insertar) vende el cupo dos veces.
- Un mismo DNI o correo puede terminar con varias cuentas.
- Si el catálogo está fijo en el código o en la base de datos, cada cambio (nuevo taller, cambio de horario, charla cancelada) exige intervención técnica y puede dejar a participantes inscribiéndose en algo que ya no existe.

**Objetivos**

1. Registrar al participante con DNI, nombres, correo y categoría.
2. Garantizar una sola cuenta por DNI y por correo.
3. Garantizar que los inscritos nunca superan el cupo del taller, incluso con solicitudes simultáneas o con ediciones del organizador en curso.
4. Calcular el monto en el servidor según categoría y taller.
5. Permitir al organizador registrar, editar y desactivar ponencias y talleres sin tocar el código.
6. Impedir cambios que rompan inscripciones existentes (por ejemplo, bajar el cupo por debajo de los inscritos).
7. Proteger los datos personales (Ley N.° 29733) y restringir la gestión a personas autorizadas, con registro de cada cambio.

**No objetivos (fuera del alcance)**

- Pago con comprobante, asistencia con QR y certificado con código de validación (pasos 2 a 4 del sitio oficial).
- Conexión con el sistema de inscripciones real; la demo corre en entorno local con datos ficticios.
- Eliminación física de actividades (se desactivan; nunca se borran).
- Cancelación automática de inscripciones al desactivar un taller, reembolsos y notificaciones por correo a los inscritos.
- Gestión de usuarios organizadores desde la interfaz (se crean por migración o variable de entorno).
- Recuperación de cuenta del participante y correos de confirmación.

## 3. Usuarios y roles

| Usuario | Descripción | Necesidad principal |
|---|---|---|
| **Participante estudiante** | Estudiante con código universitario. | Inscribirse con tarifa de estudiante. |
| **Participante público general** | Profesional o público externo. | Inscribirse con tarifa general. |
| **Organizador FIIS** | Persona autorizada de la FIIS. Rol `ORGANIZADOR`. | Mantener el catálogo (alta, edición, baja lógica) y ver cuántos inscritos tiene cada taller. |

El participante **no** inicia sesión: se registra con sus datos. Solo el organizador se autentica.

## 4. Reglas de negocio

### 4.1 Tarifas e inscripción

| Concepto | Estudiante | Público general |
|---|---|---|
| Pase de dos días (ponencias) | S/ 20,00 | S/ 30,00 |
| Cada taller | S/ 30,00 | S/ 40,00 |

- El monto = pase + taller elegido (si lo hay). Ejemplo: estudiante en «PROGRAMACIÓN DE RED - SDN» = S/ 50,00.
- El precio **nunca** llega desde el navegador; lo calcula el servidor con los precios vigentes del taller **en el momento de inscribirse**, y se guarda en la inscripción.
- El taller es **opcional**: se puede inscribir solo al pase.
- Categoría *Estudiante* exige código universitario; *Público general* no lo lleva.
- DNI: texto de ocho dígitos (conserva ceros iniciales).
- Correo: se recorta y se pasa a minúsculas antes de comparar.
- Estado inicial de toda inscripción: **PENDIENTE_DE_PAGO**.

### 4.2 Gestión de actividades

| Regla | Detalle |
|---|---|
| Campos de una **ponencia** | Título (1–200), expositor (1–200), fecha. |
| Campos de un **taller** | Título (1–200), instructores (1–300), fecha, cupos (≥ 1), precio estudiante y precio público (≥ 0, dos decimales). |
| Estado | Toda actividad nace **activa**. Puede **desactivarse** y **reactivarse**. No existe borrado físico. |
| Visibilidad pública | El catálogo y la inscripción solo consideran actividades **activas**. Una actividad inactiva no se muestra ni se puede reservar. |
| Cupos al editar | El nuevo cupo **no puede ser menor** que los inscritos actuales (`ocupados`). |
| Precios al editar | Un cambio de precio afecta solo a inscripciones **futuras**; las ya creadas conservan su monto. |
| Taller desactivado con inscritos | Se permite. Las inscripciones existentes **se conservan** sin cambios; el organizador ve cuántas hay. No se admiten nuevas. |
| Edición concurrente | Dos organizadores editando la misma actividad: gana el primero; el segundo recibe un conflicto de versión y debe recargar. |
| Auditoría | Cada alta, edición y cambio de estado registra quién, cuándo, qué actividad y qué campos cambiaron (sin datos personales de participantes). |

## 5. Requerimientos funcionales

### 5.1 Inscripción pública

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-01 | Consultar el catálogo. | Se muestran las ponencias y los talleres **activos** con fecha, instructores o expositor, cupos disponibles y precio según categoría. Un taller sin cupos aparece como agotado y no se puede seleccionar. Los talleres inactivos no aparecen. Un taller inexistente devuelve HTTP 404. |
| RF-02 | Registrar al participante. | Se piden DNI, nombres, correo y categoría; código universitario obligatorio para Estudiante. Un registro válido devuelve 201 con monto y estado «pendiente de pago». Datos inválidos devuelven 400 y no crean filas. |
| RF-03 | Una sola cuenta por DNI y por correo. | DNI o correo ya registrados devuelven 409 `CUENTA_EXISTENTE`. El correo se normaliza (espacios y mayúsculas). |
| RF-04 | Respetar los cupos. | Los inscritos nunca superan el cupo. Con dos solicitudes simultáneas por el último cupo se obtiene un 201 y un 409 `SIN_CUPOS`, y la persona rechazada no queda registrada a medias. |
| RF-05 | Completar el DNI por lector de código de barras o ingreso manual. | Una lectura válida completa el campo sin enviar el formulario. Una inválida limpia el valor, avisa y permite reintentar o digitar. Ambas vías conservan ceros iniciales y exigen pulsar «Confirmar inscripción». |
| RF-06 | Comunicar el resultado. | Botón deshabilitado mientras se envía. Mensajes distintos para datos inválidos, cuenta existente, taller sin cupos y taller no disponible (con alternativa: otro taller o solo pase). Monto y estado visibles solo tras el 201. |

### 5.2 Gestión del catálogo (organizador)

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-07 | **Registrar una ponencia o un taller.** | El organizador completa los campos de la sección 4.2. Un alta válida devuelve 201 con el identificador, la actividad queda **activa** y con `ocupados = 0`, y aparece en el catálogo público. Datos incompletos o inválidos (cupos < 1, precio negativo, fecha vacía, título vacío) devuelven 400 y no crean filas. |
| RF-08 | **Editar una ponencia o un taller.** | Se modifican los campos permitidos y la respuesta devuelve la actividad actualizada con su nueva versión. En un taller, un cupo menor que los inscritos devuelve 409 `CUPOS_MENORES_QUE_INSCRITOS` y no cambia nada. Si la versión enviada no coincide con la actual, devuelve 409 `VERSION_DESACTUALIZADA`. Un identificador inexistente devuelve 404. Los cambios se reflejan en el catálogo público. Las inscripciones existentes conservan su monto. |
| RF-09 | **Desactivar y reactivar una ponencia o un taller.** | Al desactivar, la actividad desaparece del catálogo público y no admite nuevas inscripciones; una solicitud de inscripción a un taller inactivo devuelve 409 `TALLER_INACTIVO`. Las inscripciones existentes se conservan. La respuesta informa cuántos inscritos tiene el taller. Reactivar la devuelve al catálogo. La operación es idempotente. No se puede borrar físicamente. |
| RF-10 | **Consultar actividades para gestión.** | El organizador ve ponencias y talleres **activos e inactivos**, con estado, inscritos, cupos y versión; puede filtrar por tipo y estado. |
| RF-11 | **Acceso restringido del organizador.** | Sin sesión válida, los endpoints de gestión devuelven 401. Con sesión de un usuario sin rol `ORGANIZADOR`, 403. Los endpoints públicos no requieren sesión. La sesión expira por inactividad. |
| RF-12 | **Confirmación y mensajes en la gestión.** | Desactivar y reactivar piden confirmación; si el taller tiene inscritos, el mensaje lo indica. Los errores 400 y 409 se muestran junto al campo o acción que los causó, y el formulario conserva lo escrito. |

## 6. Requerimientos no funcionales

| ID | Requerimiento | Criterio |
|---|---|---|
| RNF-01 | Protección de datos personales. | Aviso de finalidad en el formulario (Ley N.° 29733); validación en el servidor; consultas parametrizadas; usuario de BD con permisos limitados; secretos fuera del repositorio; sin nombres, correo, DNI, código universitario ni lectura cruda en logs, analítica, auditoría o errores. |
| RNF-02 | Mantenibilidad y pruebas. | Los casos de uso se prueban con repositorios en memoria; las pruebas de concurrencia corren además contra PostgreSQL. |
| RNF-03 | Accesibilidad. | Campos etiquetados, mensajes de error anunciados, navegación por teclado, también en el panel de gestión. |
| RNF-04 | Entrega continua. | CI compila, prueba y verifica migraciones; CD despliega a ensayo con verificación posdespliegue. |
| RNF-05 | **Seguridad de la gestión.** | Contraseñas con hash adaptativo (Argon2id o BCrypt); cookie de sesión `HttpOnly`, `Secure` y `SameSite`; protección CSRF; autorización verificada en el servidor en cada endpoint (no solo ocultando botones en la interfaz); límite de intentos de inicio de sesión. |
| RNF-06 | **Trazabilidad.** | Toda operación de alta, edición y cambio de estado queda en el registro de auditoría con usuario, fecha, acción, actividad y cambios; el registro no se puede editar desde la aplicación. |
| RNF-07 | **Integridad bajo concurrencia.** | Ni editar el cupo ni desactivar un taller mientras se inscribe gente puede dejar `ocupados > cupos` ni permitir una inscripción a un taller ya desactivado; lo garantiza una sola sentencia atómica y las restricciones de la base de datos. |

## 7. Flujos de usuario

### 7.1 Participante

1. Abre la página de registro y ve el catálogo activo (RF-01).
2. Elige categoría; si es Estudiante aparece el código universitario.
3. Completa el DNI (escáner o teclado), nombres y correo.
4. Elige un taller (opcional); ve el total como referencia.
5. Acepta el aviso de datos y pulsa **Confirmar inscripción**.
6. Ve el monto y el estado «pendiente de pago» **solo** si el servidor respondió 201.
7. Ante 409 `SIN_CUPOS` o `TALLER_INACTIVO` se le ofrece otro taller o inscribirse solo al pase.

### 7.2 Organizador

1. Inicia sesión en el panel de gestión.
2. Ve la lista de ponencias y talleres (activos e inactivos) con inscritos y cupos.
3. **Registrar:** pulsa «Nueva ponencia» o «Nuevo taller», completa el formulario y guarda; la actividad aparece en el catálogo público.
4. **Editar:** abre una actividad, cambia los campos y guarda; si alguien más la editó antes, se le pide recargar.
5. **Desactivar:** pulsa «Desactivar», lee la advertencia (por ejemplo, «Este taller tiene 12 inscritos; se conservarán, pero no se aceptarán nuevos») y confirma. Puede **reactivar** después.
6. Cierra sesión.

## 8. Métricas de éxito

| Métrica | Meta |
|---|---|
| Sobreventa de cupos en la prueba de concurrencia | 0 |
| Cuentas duplicadas por DNI o correo | 0 |
| Filas huérfanas tras un rechazo | 0 |
| Inscripciones aceptadas en un taller inactivo | 0 |
| Talleres con `ocupados > cupos` tras ediciones concurrentes | 0 |
| Accesos a gestión sin sesión o sin rol que devuelven datos | 0 |
| Cambios de catálogo sin registro de auditoría | 0 |
| Criterios RF-01 a RF-12 cumplidos en la demostración y en las pruebas | 100 % |

## 9. Supuestos, riesgos y dependencias

| Tipo | Detalle | Mitigación |
|---|---|---|
| Supuesto | El formato del código universitario no está publicado; la demo adopta uno. | Confirmar con la FIIS antes del uso real. |
| Supuesto | El catálogo inicial se copia del sitio oficial (26 de noviembre de 2026). | Datos en el Anexo A de la guía; luego se mantiene con el panel de gestión. |
| Supuesto | Hay un solo rol de gestión (`ORGANIZADOR`) y pocos usuarios. | Roles más finos quedan para una versión posterior. |
| Supuesto | Desactivar un taller no cancela ni reembolsa inscripciones. | Decisión explícita; la FIIS gestiona esos casos fuera del sistema. |
| Riesgo | Sobreventa por concurrencia. | `UPDATE … WHERE ocupados < cupos AND activo` + restricción `CHECK` en BD. |
| Riesgo | Un organizador baja el cupo por debajo de los inscritos. | `UPDATE … WHERE ocupados <= :cupos` + validación y 409. |
| Riesgo | Dos organizadores se pisan al editar. | Bloqueo optimista con columna `version`. |
| Riesgo | Acceso no autorizado a la gestión. | Autenticación, autorización en el servidor, CSRF, límite de intentos, pruebas 401/403. |
| Riesgo | Filtrado de datos personales en logs o auditoría. | Política RNF-01; la auditoría solo guarda datos de la actividad. |
| Riesgo | El 409 por cuenta existente revela que un DNI/correo está inscrito. | Aceptable en la demo; en producción responder sin confirmar a terceros. |
| Dependencia | Lector de código de barras (con alternativa manual). | Ensayo técnico previo. |
| Dependencia | Cuenta de organizador inicial. | Se crea por migración con credencial tomada de variable de entorno, nunca del repositorio. |

## 10. Criterios de aceptación globales (Definition of Done)

- [ ] RF-01 a RF-12 y RNF-01 a RNF-07 verificados.
- [ ] Prueba de concurrencia de inscripción aprobada: un 201 y un 409 `SIN_CUPOS`; `ocupados = cupos`; una sola fila de inscripción; el rechazado no quedó registrado.
- [ ] Pruebas de gestión aprobadas: alta, edición, desactivación y reactivación; cupo menor que inscritos rechazado; conflicto de versión; inscripción a taller inactivo rechazada.
- [ ] Pruebas de acceso aprobadas: 401 sin sesión y 403 sin rol en todos los endpoints de gestión.
- [ ] Cada cambio de catálogo deja una fila en la auditoría.
- [ ] Pipeline CI en verde y despliegue a ensayo verificado.
- [ ] El ingeniero revisó dirección de dependencias, frontera de la transacción, autorización y manejo de errores del código generado por IA.
