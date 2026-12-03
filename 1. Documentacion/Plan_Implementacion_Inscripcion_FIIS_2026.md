# Plan de implementación · Inscripción y gestión de actividades del Ciclo FIIS 2026

Relacionados: [PRD](PRD_Inscripcion_Talleres_FIIS_2026.md) · [TRD](TRD_Inscripcion_Talleres_FIIS_2026.md) · [Esquema del backend](Esquema_Backend_Inscripcion_FIIS_2026.md)

Versión 1.1: incorpora el registro, la edición y la desactivación de ponencias y talleres, el acceso del organizador y la auditoría.

Plan por fases, sin fechas fijas: cada fase se cierra cuando cumple su criterio de salida. Las tareas marcan quién actúa: **Ing.** (ingeniero de software), **IA** (agente de código o de pruebas, siempre supervisado) y **CI** (pipeline).

**Alcance de la demostración en vivo.** La demostración muestra la inscripción (fases 6, 7 y 10). La gestión del catálogo forma parte del producto y se construye y prueba completa, pero en la ponencia se presenta ya preparada, con un recorrido corto (alta, desactivación y su efecto en el catálogo público).

---

## Resumen de fases

| Fase | Objetivo | Criterio de salida |
|---|---|---|
| 0 | Preparación del entorno | Repositorio, BD local y pipeline vacío funcionando |
| 1 | Requisitos y decisiones | PRD y TRD acordados; criterios de aceptación fijados |
| 2 | Persistencia | Migraciones aplican en BD limpia; restricciones verificadas |
| 3 | Núcleo (dominio y casos de uso) | Pruebas unitarias en verde (inscripción y gestión) |
| 4 | Adaptadores y API pública | Contrato público cumplido; integración con PostgreSQL en verde |
| 5 | **Seguridad y API de gestión** | RF-07 a RF-11 y RNF-05, RNF-06 verificados; 401/403 en todas las rutas admin |
| 6 | Concurrencia | Pruebas RF-04 y RNF-07 aprobadas |
| 7 | Frontend de inscripción | RF-01, RF-05 y RF-06 cumplidos |
| 8 | **Frontend de gestión** | RF-07 a RF-10 y RF-12 cumplidos en el panel |
| 9 | Pruebas de extremo a extremo | Flujos de participante y de organizador probados desde React |
| 10 | CI/CD y posdespliegue | Pipeline en verde; despliegue a ensayo verificado |
| 11 | Ensayo y cierre | Ensayo técnico completo; listas de verificación firmadas |

---

## Fase 0 · Preparación

- [ ] **Ing.** Crear repositorio con estructura `backend/` y `frontend/`.
- [ ] **Ing.** Instalar Java 21, PostgreSQL 17, Node.js LTS y Docker (Testcontainers).
- [ ] **Ing.** Configurar variables de entorno locales (`DB_URL`, `DB_USER`, `DB_PASSWORD`, `APP_CORS_ORIGINS`, `ADMIN_INICIAL_USUARIO`, `ADMIN_INICIAL_HASH`); `.env` en `.gitignore`.
- [ ] **Ing.** Generar el hash de la contraseña del organizador de ensayo fuera del repositorio.
- [ ] **CI** Pipeline mínimo que compila backend y frontend.
- [ ] **Ing.** Definir el archivo de contexto para agentes (alcance, convenciones, qué no tocar).

## Fase 1 · Requisitos y decisiones

- [ ] **Ing.** Validar con la FIIS las reglas de negocio, los precios y **las reglas de gestión** (qué campos se editan, qué pasa al desactivar un taller con inscritos).
- [ ] **Ing.** Confirmar el formato del código universitario o dejarlo registrado como supuesto.
- [ ] **Ing.** Decidir el inicio de sesión del organizador (local o proveedor institucional de la UNAS).
- [ ] **Ing.** Acordar con la FIIS el rango de fechas válido de las actividades.
- [ ] **Ing.** Fijar criterios de aprobación **antes** de programar (sección 10 del PRD).
- [ ] **Ing.** Registrar decisiones: arquitectura en cebolla, `UPDATE … RETURNING`, JDBC, Flyway, baja lógica (sin borrado físico), bloqueo optimista con `version`.
- [ ] **Ing.** Redactar la pregunta de apertura y guardar la respuesta para la prueba final.

## Fase 2 · Persistencia (PostgreSQL)

- [ ] **IA** Proponer `V1__esquema_inicial.sql` a partir del documento de esquema (incluye `activo`, `version`, `usuario_admin`, `auditoria_admin`).
- [ ] **Ing.** Revisar: DNI como texto de 8 dígitos, `UNIQUE` en DNI y correo, `CHECK` de cupos, `CHECK` código/categoría, precios ≥ 0, títulos no vacíos.
- [ ] **Ing.** Revisar permisos de la aplicación: sin `DELETE` sobre actividades; solo `INSERT` y `SELECT` sobre la auditoría.
- [ ] **Ing.** Crear `V2__datos_catalogo_demo.sql` con los datos del Anexo A (participantes ficticios).
- [ ] **Ing.** Crear `V3__organizador_inicial.sql` con el hash tomado del entorno.
- [ ] **CI** Aplicar migraciones sobre BD temporal.

**Verificación:** insertar un taller con `ocupados > cupos` falla; dos participantes con el mismo DNI fallan; un taller con precio negativo o título vacío falla.

## Fase 3 · Núcleo: dominio y casos de uso

- [ ] **Ing.** Escribir o aprobar los tipos del dominio: `Dni`, `CorreoNormalizado`, `Categoria`, `Tarifa`, `Taller`, `Ponencia`, `Actor`.
- [ ] **IA** Implementar `RegistrarParticipante` con puertos `Participantes`, `Talleres`, `Inscripciones` (considerando taller inactivo).
- [ ] **IA** Implementar `GestionarTalleres` y `GestionarPonencias` (crear, editar, cambiar estado, listar) con el puerto `Auditoria`.
- [ ] **IA** Crear repositorios **en memoria** para pruebas.
- [ ] **Ing.** Revisar que no haya imports de Spring, HTTP ni SQL en `domain` y `application`.
- [ ] **CI** Pruebas unitarias:
  - Inscripción: validaciones, normalización de correo, monto S/ 50,00 (estudiante + SDN), código obligatorio para Estudiante, taller inactivo rechazado.
  - Gestión: alta válida; cada campo inválido; edición con cupos menores que inscritos rechazada; desactivar y reactivar; desactivar dos veces es idempotente; cada operación invoca la auditoría.

## Fase 4 · Adaptadores y API pública

- [ ] **IA** Implementar `TalleresJdbc` (con `reservarCupo` que incluye `activo`), `ParticipantesJdbc` e `InscripcionesJdbc`, delimitando puerto, consulta y resultados esperados.
- [ ] **Ing.** Revisar: consultas parametrizadas, traducción de duplicados a `CuentaExistente`, `UPDATE` sin filas → `SinCupos` o `TallerInactivo` según el estado real.
- [ ] **IA** Implementar `CatalogoController`, `InscripcionController`, DTO y `ManejadorErrores`.
- [ ] **Ing.** Revisar frontera de la transacción en `configuration` y el mapeo 400/404/409.
- [ ] **CI** Pruebas de integración con Testcontainers y de contrato de la API pública (el catálogo no muestra actividades inactivas).

**Verificación de privacidad:** buscar en logs y respuestas de error que no aparezcan DNI, correo, nombres ni código universitario.

## Fase 5 · Seguridad y API de gestión

- [ ] **IA** Implementar `PonenciasJdbc` y las operaciones de gestión de `TalleresJdbc`: `crear`, `actualizar` (con `version` y `ocupados <= cupos`), `cambiarEstado`, `listarTodos`.
- [ ] **IA** Implementar `AuditoriaJdbc`.
- [ ] **IA** Implementar `TalleresAdminController`, `PonenciasAdminController` y `SesionController`.
- [ ] **IA** Implementar `SeguridadConfig` (sesión, CSRF, hash de contraseñas, bloqueo por intentos, `/api/admin/**` solo para `ORGANIZADOR`).
- [ ] **Ing.** Revisar a mano: autorización en el servidor (no solo en la interfaz), cabeceras de cookie, mensajes de error uniformes, que el actor llegue al núcleo sin tipos de Spring.
- [ ] **Ing.** Revisar que la auditoría no guarde datos personales de participantes y que se escriba en la misma transacción.
- [ ] **CI** Pruebas de contrato de la API de gestión: alta (201), campos inválidos (400), edición (200), `VERSION_DESACTUALIZADA` (409), `CUPOS_MENORES_QUE_INSCRITOS` (409), inexistente (404), estado (200 e idempotente).
- [ ] **CI** Pruebas de seguridad: todas las rutas admin dan 401 sin sesión, 403 con rol incorrecto y 403 sin token CSRF; límite de intentos de inicio de sesión.
- [ ] **CI** Prueba de auditoría: una fila por operación exitosa, ninguna por una fallida.

## Fase 6 · Concurrencia

**Inscripción (RF-04)**

- [ ] **IA** Proponer un caso de prueba derivado de RF-04 (agente de pruebas independiente del de desarrollo).
- [ ] **Ing.** Contrastarlo con la prueba de integración preparada.
- [ ] **CI** Ejecutar contra PostgreSQL: taller con 1 cupo, dos participantes distintos en simultáneo.
- [ ] **Ing.** Comprobar como conjunto: un 201 y un 409 `SIN_CUPOS`, en cualquier orden.
- [ ] **Ing.** Consultar la BD: `ocupados = cupos`, una fila de inscripción, el rechazado no quedó registrado.

**Gestión bajo concurrencia (RNF-07)**

- [ ] **CI** Editar el cupo a un valor menor mientras se inscribe gente: nunca `ocupados > cupos`.
- [ ] **CI** Desactivar un taller con inscripciones en curso: ninguna se acepta después del cambio.
- [ ] **CI** Dos ediciones con la misma `version`: una 200 y una 409.
- [ ] **Ing.** Decidir: si cualquier condición falla, se devuelve el cambio.

## Fase 7 · Frontend de inscripción (React + TypeScript)

- [ ] **IA** Cliente de API tipado (`features/catalogo/api.ts`, `features/inscripciones/api.ts`) que traduce estado HTTP y `codigo` a resultados tipados.
- [ ] **IA** `SelectorCategoria` (código universitario solo para Estudiante, precios según categoría).
- [ ] **IA** `SelectorTaller` (cupos, precio, agotados deshabilitados, total como referencia).
- [ ] **IA** `CampoDni` (botón «Escanear DNI», intercepta Enter, descarta lectura cruda, `inputMode="numeric"`, conserva ceros).
- [ ] **IA** `FormularioInscripcion` (etiquetas, aviso de finalidad, botón pendiente, mensajes accesibles, editable tras error; mensaje específico para `TALLER_INACTIVO` con alternativa).
- [ ] **IA** `RegistroPage` (monto y estado solo tras el 201).
- [ ] **Ing.** Revisar accesibilidad, que el precio no se envíe al servidor y que no haya llamadas HTTP dispersas.
- [ ] **CI** Pruebas de componentes y del cliente de API.

## Fase 8 · Frontend de gestión (panel del organizador)

- [ ] **IA** `features/admin/api.ts`: cliente con manejo del token CSRF y de 401 (redirige al inicio de sesión) y 409 (`VERSION_DESACTUALIZADA`, `CUPOS_MENORES_QUE_INSCRITOS`) como resultados tipados.
- [ ] **IA** `features/admin/InicioSesion.tsx` y protección de rutas del panel (la protección real está en el servidor).
- [ ] **IA** `features/admin/ListaActividades.tsx`: pestañas Talleres y Ponencias; columnas de estado, inscritos/cupos y fecha; filtro activas/inactivas/todas.
- [ ] **IA** `features/admin/FormularioTaller.tsx` y `FormularioPonencia.tsx`: alta y edición, errores 400 junto a cada campo, conserva lo escrito ante un error, manda la `version` en la edición.
- [ ] **IA** `features/admin/ConfirmarCambioEstado.tsx`: confirmación de desactivar/reactivar; si hay inscritos, muestra el aviso («se conservarán, no se aceptarán nuevos»).
- [ ] **IA** Manejo de `VERSION_DESACTUALIZADA`: mensaje claro y botón para recargar la actividad sin perder el borrador.
- [ ] **IA** `pages/AdminPage.tsx` que compone lista, formularios y confirmación.
- [ ] **Ing.** Revisar accesibilidad (foco en diálogos, errores anunciados, teclado) y que ninguna regla de negocio se implemente solo en el cliente.
- [ ] **CI** Pruebas de componentes: lista con inactivas, formulario con errores por campo, confirmación con inscritos, manejo de 401 y 409.

## Fase 9 · Pruebas de extremo a extremo

**Participante (guion de la demostración, sección 5 de la guía)**

1. Elegir categoría *Estudiante*.
2. Escanear la etiqueta ficticia: el DNI conserva el cero inicial y **no** hay POST.
3. Completar datos y elegir «PROGRAMACIÓN DE RED - SDN» (un cupo en la copia de ensayo).
4. Pulsar «Confirmar inscripción».
5. Pestaña Red: 201 con monto S/ 50,00; el taller pasa a «agotado» al recargar.
6. Repetir con el mismo DNI: 409 `CUENTA_EXISTENTE`.

**Organizador (recorrido corto)**

1. Iniciar sesión.
2. Registrar un taller nuevo: aparece en el catálogo público.
3. Editar el título y subir el cupo: se refleja en el catálogo; intentar bajar el cupo por debajo de los inscritos muestra el rechazo.
4. Desactivar un taller con inscritos: la advertencia lo indica; desaparece del catálogo público y una inscripción nueva es rechazada con `TALLER_INACTIVO`.
5. Reactivarlo: vuelve al catálogo.
6. Revisar que la auditoría registró cada acción.

- [ ] **Ing.** Ejecutar ambos guiones completos al menos una vez antes del ensayo.
- [ ] **Ing.** Probar también: lectura inválida del escáner, categoría Público general, taller agotado, inscripción solo al pase, sesión expirada en el panel, edición simultánea desde dos navegadores.

## Fase 10 · CI/CD y posdespliegue

- [ ] **CI** Compilar Java y React; ejecutar pruebas (unitarias, integración, concurrencia, seguridad); verificar migraciones en BD temporal; analizar dependencias.
- [ ] **Ing.** Revisar la evidencia y aprobar o devolver.
- [ ] **CD** Publicar artefacto versionado en el entorno de ensayo.
- [ ] **CD** Pruebas posdespliegue: versión activa, catálogo desde el navegador, inscripción de un participante sintético en un taller reservado para pruebas, inicio de sesión del organizador de ensayo y alta/desactivación de una actividad de prueba.
- [ ] **Ing.** Definir quién evalúa anomalías y decide la recuperación.

## Fase 11 · Ensayo y cierre

- [ ] **Ing.** Ensayo técnico completo de la demostración, incluido el plan B si falla el lector de código de barras (ingreso manual).
- [ ] **Ing.** Tener preparada la prueba de concurrencia, el recorrido del organizador y la secuencia del pipeline; distinguir lo **previsto** de lo **observado en vivo**.
- [ ] **Ing.** Cierre: «Dos personas confirmaron a la vez el último cupo… ¿qué parte atribuirían a React, cuál al caso de uso y cuál a la base de datos?».

---

## Matriz de trazabilidad

| Requerimiento | Fase | Verificación |
|---|---|---|
| RF-01 Catálogo | 4, 7 | Contrato API (solo activos), prueba de componente, 404 por taller inexistente |
| RF-02 Registro | 3, 4 | Pruebas unitarias y de contrato (201/400) |
| RF-03 Cuenta única | 2, 4 | `UNIQUE` en BD + 409 `CUENTA_EXISTENTE` |
| RF-04 Cupos | 2, 4, 6 | `CHECK` + `UPDATE … RETURNING` + prueba de concurrencia |
| RF-05 Lector de DNI | 7, 9 | Pruebas de `CampoDni`, ensayo con etiqueta ficticia |
| RF-06 Comunicación | 7, 9 | Pruebas de formulario y guion de demostración |
| **RF-07 Registrar ponencia/taller** | 3, 5, 8, 9 | Pruebas unitarias, contrato 201/400, formulario del panel, recorrido del organizador |
| **RF-08 Editar ponencia/taller** | 3, 5, 6, 8, 9 | Contrato 200/404/409, concurrencia de versión y de cupos, formulario del panel |
| **RF-09 Desactivar/reactivar** | 3, 5, 6, 8, 9 | Idempotencia, `TALLER_INACTIVO`, catálogo sin inactivas, confirmación con inscritos |
| **RF-10 Consultar para gestión** | 5, 8 | Contrato del listado con inactivos, filtros, componente de lista |
| **RF-11 Acceso restringido** | 5, 8 | 401/403/CSRF en todas las rutas admin, límite de intentos |
| **RF-12 Confirmación y mensajes** | 8, 9 | Pruebas de componentes de confirmación y errores por campo |
| RNF-01 Datos personales | 1, 4, 5 | Revisión de logs, errores y auditoría; permisos de BD |
| RNF-02 Mantenibilidad | 3, 6 | Repositorios en memoria + Testcontainers |
| RNF-03 Accesibilidad | 7, 8 | Revisión del ingeniero y pruebas de rol/etiqueta |
| RNF-04 Entrega continua | 10 | Pipeline en verde y verificación posdespliegue |
| **RNF-05 Seguridad de la gestión** | 5 | Pruebas de seguridad, revisión del ingeniero de la configuración |
| **RNF-06 Trazabilidad** | 5 | Prueba de auditoría; permisos de solo inserción |
| **RNF-07 Integridad bajo concurrencia** | 6 | Pruebas de edición de cupo, desactivación y versión en paralelo |

## Riesgos de ejecución

| Riesgo | Probabilidad | Respuesta |
|---|---|---|
| Falla el lector de código de barras en vivo | Media | Ingreso manual del DNI (RF-05) |
| Falla de red o de la BD durante la demo | Media | Entorno local y capturas del flujo previamente grabadas |
| La IA genera pruebas que repiten su propia interpretación | Media | Derivar casos de los criterios del PRD y contrastarlos con el ingeniero |
| Autorización solo en la interfaz y no en el servidor | Media | Prueba automática que recorre todas las rutas admin sin sesión y con rol incorrecto |
| El agente de código añade borrado físico o permisos amplios en BD | Baja | Revisión de permisos en la fase 2 y prueba de que la aplicación no puede hacer `DELETE` |
| Datos personales en logs o auditoría | Baja | Revisión explícita en fases 4 y 5 y análisis en CI |
| Edición del catálogo que deja inscripciones inconsistentes | Media | Reglas atómicas en SQL (`ocupados <= cupos`, `version`) y pruebas de concurrencia |
| Alcance mayor al tiempo de la ponencia | Alta | Priorizar fases 6 y 9; la gestión del catálogo se muestra preparada |

## Definición de terminado

- [ ] Todas las casillas de las fases 0 a 11 completas o justificadas.
- [ ] Criterios de la sección 10 del PRD cumplidos.
- [ ] Evidencia (pruebas, pipeline, consulta a BD, registro de auditoría) disponible para mostrar.
