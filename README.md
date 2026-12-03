# Inscripción y gestión de actividades · VIII Ciclo FIIS 2026 (UNAS)

Aplicación web que implementa la etapa 1 «Regístrate» del Ciclo FIIS 2026. Se construyó como demostración de la ponencia «El rol del ingeniero de software en la era de la inteligencia artificial».

- **Participantes:** consultan las ponencias y talleres activos y se inscriben al pase de dos días, con un taller opcional. Indican su categoría (Estudiante o Público general) y registran su DNI con un lector de código de barras o con el teclado.
- **El sistema** impide cuentas duplicadas (mismo DNI o correo) y no vende más cupos de los que tiene un taller, aunque varias personas se inscriban a la vez. El precio lo calcula el servidor.
- **Organizador:** inicia sesión para registrar, editar, desactivar y reactivar ponencias y talleres. Cada cambio queda auditado.

## Estructura

| Carpeta | Contenido |
|---|---|
| [`1. Documentacion`](1.%20Documentacion) | PRD, TRD, esquema del backend, plan de implementación y guía del desarrollo en vivo |
| [`2. BackEnd`](2.%20BackEnd) | API REST en Java 21, Spring Boot 3.5, JDBC, Flyway y PostgreSQL, con arquitectura en cebolla ([README](2.%20BackEnd/README.md)) |
| [`3. FrontEnd`](3.%20FrontEnd) | Interfaz en React 19, TypeScript, Vite y Tailwind CSS ([README](3.%20FrontEnd/README.md)) |
| [`4. Prototipado`](4.%20Prototipado) | Diseño de referencia: sistema visual «Academic Conclave» y pantallas de conferencias, registro y reportes en escritorio y móvil |

## Requisitos

- JDK 21 o superior y Maven 3.9 o superior
- PostgreSQL (probado con la versión 11)
- Node.js 20.19 o superior

## Puesta en marcha local

**1. Bases de datos.** Créalas una vez:

```sql
CREATE DATABASE fiis_inscripciones;
CREATE DATABASE fiis_inscripciones_test;   -- solo para las pruebas
```

**2. Configuración del backend.**
- Copia `2. BackEnd/.env.example` a `2. BackEnd/.env`.
- Completa `DB_USER`, `DB_PASSWORD` y `ADMIN_INICIAL_HASH`, el hash Argon2id de la contraseña del organizador. Para generarlo, sigue el [README del backend](2.%20BackEnd/README.md#configuración-local-env).
- El `.env` no se versiona. Las credenciales nunca van en el repositorio.

**3. Backend**, en una terminal:

```bash
cd "2. BackEnd"
mvn spring-boot:run        # http://localhost:8080
```

Al arrancar sobre una base vacía, Flyway crea las tablas y carga los datos de ejemplo y el organizador inicial (`organizador`).

**4. Frontend**, en otra terminal:

```bash
cd "3. FrontEnd"
npm install
npm run dev                # http://localhost:5173
```

En desarrollo, Vite reenvía `/api` al backend. El navegador ve un solo origen, así que no hace falta configurar CORS.

| Ruta | Pantalla |
|---|---|
| `/` | Conferencias: ponencias y talleres activos, cupos y precios |
| `/registro` | Inscripción del participante |
| `/gestion` | Panel del organizador (requiere inicio de sesión) |

**Acceso a Gestión (entorno local):**

| Usuario | Contraseña |
|---|---|
| `organizador` | `Fiis-oYbscv3w8aSf` |

Esta contraseña corresponde al `ADMIN_INICIAL_HASH` del `.env` local. Sirve solo para desarrollo y para la demostración. En cualquier otro entorno, genera otra contraseña con su propio hash.

## Pruebas

```bash
cd "2. BackEnd" && mvn test    # unitarias, integración, concurrencia, seguridad y arquitectura
cd "3. FrontEnd" && npm test   # componentes y cliente de la API
```

Las pruebas de integración del backend usan la base `fiis_inscripciones_test` y la vacían en cada prueba. Nunca apuntes `DB_URL_TEST` a la base de desarrollo.

## Recorrido de la demostración

1. En `/`, el taller «PROGRAMACIÓN DE RED - SDN» aparece con un cupo libre: tiene 30 cupos y 29 ocupados en los datos de ejemplo.
2. En `/registro`, elige Estudiante y escanea el DNI. El número aparece en el campo sin enviar nada. Elige el taller SDN y confirma: el servidor devuelve el monto y el estado «Pendiente de pago».
3. El taller pasa a agotado. Si repites el mismo DNI, el sistema responde que la cuenta ya existe.
4. En `/gestion`:
   - Si intentas bajar el cupo de un taller por debajo de sus inscritos, el sistema lo rechaza.
   - Si desactivas un taller, el sistema avisa cuántos inscritos tiene y el taller deja de aparecer en el catálogo público.

Para repetir la demostración desde cero, borra y vuelve a crear `fiis_inscripciones`. El siguiente arranque del backend la vuelve a llenar.

## Buenas prácticas según ISO/IEC 25010

La norma ISO/IEC 25010 define el modelo de calidad del producto software. Esta sección muestra, para cada característica, qué hace el proyecto y dónde se puede comprobar. Se usan los nombres de la versión 2011, la más conocida. En la versión 2023, «Usabilidad» pasa a llamarse «Capacidad de interacción» y «Portabilidad», «Flexibilidad».

### Adecuación funcional
- **Completitud:** cada requisito funcional del PRD (RF-01 a RF-12) corresponde a una pantalla y a un endpoint. Los README del backend y del frontend indican cuál cubre cada uno.
- **Corrección:**
  - El precio lo calcula siempre el servidor (`domain/Tarifa`). El frontend no envía precio ni monto, y una prueba lo verifica.
  - Los montos se guardan como `numeric(6,2)` y viajan como texto decimal (`"50.00"`), para evitar errores de redondeo.
- **Pertinencia:** solo se implementa lo que pide el PRD. Las partes del prototipo sin datos en la API no se simulan.

### Eficiencia de desempeño
- **Comportamiento temporal:**
  - La reserva de un cupo es una sola sentencia atómica (`UPDATE … SET ocupados = ocupados + 1 WHERE activo AND ocupados < cupos RETURNING id`), sin bloqueos largos ni lecturas previas.
  - Los `UPDATE … RETURNING` devuelven la fila completa, sin una segunda consulta.
- **Uso de recursos:** hay índices para las consultas frecuentes. El frontend incluye sus propias fuentes y no depende de CDN externas.

### Compatibilidad
- **Interoperabilidad:**
  - La API es REST con JSON y está documentada en el TRD.
  - Los errores llevan un `codigo` estable (`SIN_CUPOS`, `CUENTA_EXISTENTE`, `VERSION_DESACTUALIZADA`…), de modo que cualquier cliente puede reaccionar a ellos sin interpretar mensajes.
- **Coexistencia:** el frontend y la API comparten un mismo origen gracias al proxy de Vite, sin abrir CORS más de lo necesario.

### Usabilidad
- **Protección frente a errores del usuario:**
  - La validación es inmediata en el cliente, con el mensaje junto a cada campo.
  - El botón se desactiva mientras se envía, para evitar dobles envíos.
  - Desactivar una actividad pide confirmación y avisa cuántos inscritos tiene.
  - Ante un conflicto de versión, el borrador se conserva.
- **Facilidad de aprendizaje y operación:**
  - El DNI se captura con lector de código de barras o con el teclado, y conserva los ceros iniciales.
  - Cada rechazo tiene un mensaje claro y propone una salida, por ejemplo «Inscribirme solo al pase» si el taller se agotó.
- **Accesibilidad:**
  - Cada campo tiene una etiqueta asociada. Los errores usan `aria-invalid` y `aria-describedby`, y el foco va al primer campo con error.
  - Los diálogos atrapan el foco y se cierran con Escape. Hay un enlace para saltar al contenido, regiones `aria-live` para los avisos y foco visible.
  - El diseño se adapta a escritorio y móvil.

### Fiabilidad
- **Madurez y tolerancia a fallos:**
  - Nunca se venden más cupos que los disponibles, aunque muchas personas se inscriban a la vez. La base de datos lo garantiza con `CHECK (ocupados BETWEEN 0 AND cupos)` y `UNIQUE` sobre el DNI y el correo.
  - `ConcurrenciaTest` lo comprueba con hilos simultáneos: el último cupo, muchas personas por pocos cupos, el mismo DNI en paralelo, desactivar un taller mientras llegan inscripciones y dos ediciones con la misma versión.
- **Integridad ante ediciones simultáneas:** cada actividad lleva un número de `version` (bloqueo optimista). Si dos organizadores editan a la vez, uno gana y el otro recibe 409 sin perder lo que había escrito.
- **Recuperabilidad:**
  - Cada caso de uso corre en una transacción, y la auditoría se escribe en esa misma transacción.
  - En el frontend, un fallo de red se convierte en un resultado `SIN_CONEXION`, nunca en un error sin capturar.

### Seguridad
- **Confidencialidad:**
  - Las credenciales de la base de datos viven en `.env`, fuera del repositorio.
  - Los registros (logs) nunca incluyen el mensaje de las excepciones, porque puede contener datos personales.
  - El formulario muestra el aviso de tratamiento de datos de la Ley 29733.
- **Integridad:**
  - Las escrituras de gestión exigen un token CSRF.
  - La base de datos rechaza datos inválidos con `CHECK`, aunque el backend tuviera un error.
- **Autenticidad:**
  - Las contraseñas se guardan con hash Argon2id.
  - La sesión usa una cookie `HttpOnly` con expiración por inactividad.
  - Los intentos fallidos se limitan con espera creciente, y el mensaje de error es uniforme: no revela si el usuario existe.
- **Responsabilidad:** cada alta, edición, desactivación o reactivación queda registrada en `auditoria_admin` con su autor, la hora y los valores de antes y después.
- **Autorización:**
  - Se decide en el servidor: `/api/admin/**` exige el rol `ORGANIZADOR`.
  - `SeguridadAdminTest` y `CsrfRealTest` recorren las rutas sin sesión (401), con un rol incorrecto (403) y sin CSRF (403).

### Mantenibilidad
- **Modularidad:**
  - El backend usa una arquitectura en cebolla (`domain`, `application`, `infrastructure`). `domain` no depende de Spring ni de la base de datos.
  - `ArquitecturaTest` (ArchUnit) hace fallar `mvn test` si alguien rompe esa dirección de dependencias.
- **Reusabilidad:** los casos de uso dependen de puertos (`application/puerto`). Cambiar JDBC por otra tecnología solo afecta a `infrastructure`.
- **Analizabilidad:** en el frontend, cada `api.ts` traduce el estado HTTP y el `codigo` a un resultado tipado. Los componentes nunca ven códigos HTTP ni llaman a `fetch` directamente.
- **Modificabilidad:**
  - Cada decisión que puede cambiar está en un solo lugar. Por ejemplo, el formato del código de barras está solo en `lecturaDni.ts` y el esquema de la base solo en las migraciones Flyway versionadas.
  - TypeScript se usa en modo estricto.
- **Capacidad de ser probado:**
  - El backend tiene pruebas de dominio, de casos de uso con dobles en memoria, de integración de la API, de concurrencia, de seguridad y de arquitectura.
  - El frontend tiene 33 pruebas de componentes y del cliente de la API (Vitest y Testing Library).

### Portabilidad
- **Adaptabilidad:** toda la configuración que cambia entre entornos se pasa por variables de entorno, sin recompilar: base de datos, orígenes CORS, sesión, cookie `Secure` y organizador inicial.
- **Instalabilidad:**
  - Flyway crea el esquema y los datos iniciales al arrancar sobre una base vacía.
  - El frontend se compila a archivos estáticos (`npm run build`) que puede servir cualquier servidor web.
  - El SQL no usa funciones posteriores a PostgreSQL 10.

## Pendientes

Las decisiones abiertas están en la sección 12 del [TRD](1.%20Documentacion/TRD_Inscripcion_Talleres_FIIS_2026.md):
- el formato del código universitario;
- la respuesta ante una cuenta existente en producción;
- el rango de fechas válido;
- qué hacer con los inscritos de un taller desactivado;
- el inicio de sesión institucional de la UNAS.

Los títulos de las ponencias y talleres de ejemplo son provisionales. Las partes del prototipo que no se implementaron porque la API no tiene esos datos están listadas en el [README del frontend](3.%20FrontEnd/README.md#diferencias-con-el-prototipo).
