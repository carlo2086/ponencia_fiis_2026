# Frontend · Inscripción y gestión del Ciclo FIIS 2026

Interfaz web en React + TypeScript para la API de `2. BackEnd`. Sigue el diseño de `4. Prototipado` (sistema «Academic Conclave»: azul institucional, ámbar académico, Plus Jakarta Sans + Inter) y las fases 7 y 8 del Plan de implementación.

| Ruta | Pantalla | Requerimientos |
|---|---|---|
| `/` | Conferencias: ponencias y talleres activos, búsqueda, filtro por día, cupos y precios por categoría | RF-01 |
| `/registro` | Registro de participante: categoría, DNI por lector o teclado, taller opcional, aviso de datos, resultado | RF-02 a RF-06 |
| `/gestion` | Panel del organizador: inicio de sesión, resumen de ocupación, lista con pestañas y filtro, alta/edición, desactivar/reactivar | RF-07 a RF-12 |

Stack: Vite 8, React 19, React Router 7, Tailwind CSS 4, lucide-react, Vitest + Testing Library. Las fuentes se sirven desde el propio paquete (sin CDN).

## Ejecutar

Requiere Node 20.19+ y el backend corriendo en `http://localhost:8080`.

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # pruebas de componentes y del cliente de API
npm run build      # verificación de tipos + compilación a dist/
```

En desarrollo, Vite reenvía `/api` al backend (`BACKEND_URL` en `.env`, por defecto `http://localhost:8080`; ver `.env.example`). El navegador ve un solo origen, así que la cookie de sesión y la de CSRF funcionan sin CORS. En producción, sirve `dist/` detrás del mismo dominio que la API o define `VITE_API_BASE` con el origen del backend (y añádelo a `APP_CORS_ORIGINS`).

El organizador inicial es el que siembra la migración V3 del backend (`ADMIN_INICIAL_USUARIO` en `2. BackEnd/.env`).

## Estructura

```
src/
  lib/http.ts                 único punto de salida HTTP; CSRF y resultados sin excepciones
  lib/formato.ts              montos en céntimos ("50.00" → "S/ 50,00") y fechas sin zona horaria
  features/catalogo/          contrato y carga de GET /api/catalogo
  features/inscripciones/     api.ts, CampoDni, lecturaDni, SelectorCategoria, SelectorTaller, FormularioInscripcion
  features/admin/             api.ts, InicioSesion, ListaActividades, FormularioTaller/Ponencia,
                              ConfirmarCambioEstado, AvisoConflicto, ResumenOcupacion, PanelGestion
  pages/                      ConferenciasPage, RegistroPage, AdminPage
  components/                 Marco (encabezado, navegación, pie) y Dialogo (modal accesible)
```

Cada `api.ts` traduce estado HTTP y `codigo` a un resultado tipado (`sinCupos`, `versionDesactualizada`, `noAutenticado`, …); los componentes nunca ven códigos HTTP ni llaman a `fetch`.

## Decisiones que conviene conocer

- **Precio:** el cuerpo de `POST /api/inscripciones` no lleva precio ni monto (una prueba lo verifica). El total del formulario es solo una referencia; el monto que se muestra al final es el que devuelve el 201.
- **Lector de código de barras (RF-05):** «Escanear DNI» enfoca un campo de captura no controlado. Enter se intercepta, la lectura cruda se borra al procesarla y nunca pasa al estado de React. El DNI es `type="text"` con `inputMode="numeric"` para conservar los ceros. **Formato ensayado:** la etiqueta codifica 8 dígitos (se toleran espacios o un retorno final). Si las etiquetas reales usan otro formato, el único lugar que se ajusta es `features/inscripciones/lecturaDni.ts`.
- **CSRF:** antes de una escritura en `/api/admin/**`, el cliente lee la cookie `XSRF-TOKEN` y la envía en `X-XSRF-TOKEN`. Si aún no existe, la obtiene con `GET /api/admin/sesion`. Tras iniciar sesión el token rota y el cliente lo vuelve a leer en cada solicitud.
- **Sesión expirada (401):** el panel vuelve al inicio de sesión con un aviso. Ocultar pantallas no protege nada: la autorización está en el servidor.
- **Conflicto de versión (409):** el formulario conserva el borrador y ofrece «Recargar actividad», que trae la versión vigente, muestra en qué difiere y permite guardar de nuevo con la versión nueva.
- **Validación en el cliente:** replica las reglas del TRD §6 solo para dar respuesta inmediata. El cupo menor que los inscritos no se bloquea en el cliente (el dato podría estar desactualizado); lo rechaza el servidor con 409 y el mensaje aparece junto al campo.
- **Resumen de ocupación:** se calcula con las listas de gestión; no cuenta inscripciones solo al pase, porque la API no las expone.

## Diferencias con el prototipo

El prototipo muestra datos que la API no tiene, así que no se incluyen: hora y lugar de cada sesión, fotos y cargos de expositores, QR y pase de acceso, aforo de ponencias, participantes únicos, filtro por rango de fechas, exportación a CSV, mapa y simuladores de estados. El tipo «Docente / Inv.» tampoco existe: el PRD define dos categorías, Estudiante y Público general. La pestaña «Reportes» del prototipo es aquí «Gestión», con un resumen de ocupación calculado sobre los talleres.
