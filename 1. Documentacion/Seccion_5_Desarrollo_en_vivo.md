## 5. Guía paso a paso · Desarrollo en vivo de la inscripción a los talleres del Ciclo FIIS 2026

**Objetivo (diapositivas 10 a 12).** Construir en vivo una funcionalidad completa, de la interfaz a la base de datos, a partir de la etapa 1 «Regístrate» publicada en el [sitio del ciclo](https://conferenciasfiis.unas.edu.pe/): el participante crea su cuenta con DNI y correo, elige su categoría y selecciona un taller. El sistema debe impedir cuentas duplicadas y no vender más cupos de los que tiene el taller.

### Resumen de los pasos

1. Definir requisitos y decisiones antes de escribir código.
2. Construir la persistencia (PostgreSQL).
3. Construir el backend (Java 21, arquitectura en cebolla).
4. Construir el frontend (React).
5. Probar desde React.
6. Hacer la prueba independiente y decidir si se aprueba.
7. Mostrar CI/CD y las pruebas posdespliegue.
8. Cerrar con la pregunta final.

### Antes de empezar

**Origen de los datos.** El catálogo de la demostración (seis conferencias, cuatro talleres, instructores, cupos, precios y categorías) se copia del sitio oficial tal como aparecía el 26 de noviembre de 2026; los datos completos están en el Anexo A. Los participantes son ficticios. La demostración corre en un entorno local y no se conecta al sistema de inscripciones real.

**Fuera del alcance de la demo.** Los pasos 2 a 4 del sitio oficial, que no son los de esta guía (pago con comprobante, asistencia con QR y certificado con código de validación) quedan para el bloque de tendencias como ejemplos del ciclo de vida.

**Stack de la demostración.** Java 21, Spring Boot, PostgreSQL 17, React y TypeScript. Se eligió PostgreSQL 17 porque coincide con el entorno habitual del expositor y tiene soporte oficial hasta noviembre de 2029. La versión mayor más reciente es PostgreSQL 19, publicada el 19 de noviembre de 2026; la demostración no depende de funciones nuevas. [Versiones oficiales de PostgreSQL](https://www.postgresql.org/support/versioning/)

*Antes de empezar, completar el ensayo técnico de la demostración.*

### Paso 1 · Definir requisitos y decisiones antes de escribir código (diapositiva 10)

Los requisitos traducen las reglas publicadas en el sitio a criterios verificables. Donde el sitio no precisa una regla (por ejemplo, el formato del código universitario), la demo adopta una y la señala como supuesto.

| ID | Requerimiento | Criterio de aceptación |
|---|---|---|
| RF-01 | Consultar el catálogo del ciclo. | Se muestran las seis conferencias (incluidas en el pase de dos días) y los cuatro talleres con fecha, instructores, cupos disponibles y precio según la categoría elegida. Un taller sin cupos aparece como agotado y no se puede seleccionar. Un taller inexistente se rechaza con HTTP 404. |
| RF-02 | Registrar al participante. | Se piden DNI, nombres, correo y categoría (*Estudiante* o *Público general*). Si la categoría es Estudiante, el código universitario es obligatorio. El servidor calcula el monto: pase S/ 20,00 o S/ 30,00 y cada taller S/ 30,00 o S/ 40,00, según la categoría. Un registro válido devuelve HTTP 201 con el monto y el estado «pendiente de pago». Datos incompletos o con formato inválido devuelven HTTP 400 y no crean filas. |
| RF-03 | Permitir una sola cuenta por DNI y por correo. | Un DNI o un correo ya registrados devuelven HTTP 409. Los espacios exteriores y las diferencias de mayúsculas en el correo se normalizan según la regla de la demo. |
| RF-04 | Respetar los cupos del taller. | Los inscritos nunca superan el cupo. Si dos personas confirman a la vez el último cupo, se obtiene un 201 y un 409 «sin cupos», y la persona rechazada no queda registrada a medias. |
| RF-05 | Completar el DNI mediante lector de código de barras o ingreso manual. | Una lectura compatible completa el campo sin enviar el formulario. Una lectura inválida limpia el valor anterior, muestra un aviso y permite reintentar o digitar el DNI. Ambas vías conservan los ceros iniciales y exigen que el participante pulse «Confirmar inscripción». |
| RF-06 | Comunicar el resultado. | El botón se deshabilita mientras se envía. Los mensajes distinguen datos inválidos, cuenta existente y taller sin cupos; en este último caso se ofrece elegir otro taller o inscribirse solo al pase. El monto y el estado aparecen solo después del 201. |
| RNF-01 | Proteger los datos personales y las credenciales. | Informar en el formulario la finalidad del uso de los datos, conforme a la Ley N.° 29733 de Protección de Datos Personales. Validar en el servidor, usar parámetros en consultas y un usuario de aplicación con permisos limitados. Guardar secretos fuera del repositorio. Excluir nombres, correo, DNI, código universitario y lectura cruda de logs, analítica y respuestas de error. |
| RNF-02 | Facilitar pruebas y mantenimiento. | El caso de uso se puede probar con repositorios en memoria; la prueba de concurrencia se ejecuta además contra PostgreSQL. |

**Pregunta de apertura.** «Al taller "PROGRAMACIÓN DE RED - SDN" le queda un cupo en nuestra copia de ensayo. Si dos personas pulsan "Confirmar inscripción" al mismo tiempo, ¿quién se queda con él? ¿Basta con que la pantalla diga "1 disponible"?». Guardar la respuesta para la prueba final.

### Paso 2 · Persistencia (diapositiva 11)

Mostrar la migración preparada. Destacar tres decisiones: el DNI se guarda como texto de ocho dígitos para conservar los ceros iniciales; las restricciones únicas garantizan una cuenta por DNI y por correo; y la restricción de cupos impide que los inscritos superen la capacidad incluso si falla el código.

```sql
CREATE TABLE taller (
    id                bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    titulo            varchar(200) NOT NULL,
    instructores      varchar(300) NOT NULL,
    fecha             date         NOT NULL,
    cupos             integer      NOT NULL CHECK (cupos > 0),
    ocupados          integer      NOT NULL DEFAULT 0,
    precio_estudiante numeric(6,2) NOT NULL,
    precio_publico    numeric(6,2) NOT NULL,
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

CREATE TABLE inscripcion_taller (
    taller_id       bigint NOT NULL REFERENCES taller (id),
    participante_id bigint NOT NULL REFERENCES participante (id),
    PRIMARY KEY (taller_id, participante_id)
);
```

**Escribir en vivo la sentencia que reserva el cupo:**

```sql
UPDATE taller
   SET ocupados = ocupados + 1
 WHERE id = :tallerId
   AND ocupados < cupos
RETURNING id;
```

**Explicar por qué.** Consultar primero los cupos disponibles y después insertar deja una ventana en la que dos solicitudes ven «1 disponible». Con esta sentencia, PostgreSQL bloquea la fila del taller: la segunda solicitud espera, vuelve a evaluar la condición con el valor actualizado y no devuelve ninguna fila. La base de datos arbitra la concurrencia.

### Paso 3 · Backend Java 21 en arquitectura en cebolla (diapositiva 11)

El caso de uso `RegistrarParticipante` sigue este flujo: validar el DNI como texto de ocho dígitos ASCII, validar nombres y categoría, exigir el código universitario a los estudiantes, normalizar el correo, comprobar que el taller existe, calcular el monto y, en una sola transacción, insertar al participante, reservar el cupo e inscribirlo. Si algo falla, la transacción se revierte completa. Para el ejercicio, los nombres deben tener de 1 a 100 caracteres después de recortar espacios y el correo debe ser válido y tener hasta 254 caracteres; el formato del código universitario es un supuesto de la demo, pendiente de confirmar con la FIIS.

| Paquete Java | Responsabilidad y decisión visible |
|---|---|
| `domain` | Representa al participante, su categoría y el correo normalizado, y calcula el monto a partir de la tarifa. Mantiene las reglas independientes de Spring, HTTP y SQL. |
| `application` | Contiene el caso de uso `RegistrarParticipante` y los puertos `Participantes` y `Talleres`. El caso de uso recibe sus dependencias por constructor. |
| `infrastructure.persistence` | Implementa los puertos con JDBC parametrizado. Traduce la violación de `uq_participante_dni` o `uq_participante_correo` a «cuenta existente», y el `UPDATE` sin filas devueltas a «sin cupos». |
| `infrastructure.web` y `configuration` | El controlador convierte DTO en comandos y los resultados en respuestas HTTP. La configuración conecta los adaptadores y envuelve el caso de uso en una transacción, de modo que el núcleo no depende de Spring. |

**SOLID y código limpio para mostrar en pantalla.** El controlador solo traduce HTTP; las reglas quedan en el núcleo. La inversión de dependencias se observa al sustituir los adaptadores JDBC por dobles de prueba sin cambiar el caso de uso. El precio nunca llega desde el navegador: lo calcula el servidor a partir de la categoría y el taller. Usar nombres que expresen intención y mapear los errores de negocio explícitamente. Si interviene un agente de código, encargarle solo el adaptador de `Talleres`, delimitando puerto, consulta y resultados esperados. El ingeniero revisa la dirección de dependencias, la frontera de la transacción y el manejo de errores.

**Contrato compartido.** `GET /api/catalogo` devuelve conferencias y talleres con cupos disponibles y precios por categoría. `POST /api/inscripciones` recibe:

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

El campo `tallerId` es opcional. Devuelve 201 con `{"inscripcionId": …, "monto": "50.00", "estado": "PENDIENTE_DE_PAGO"}`, 400 por datos inválidos, 404 por taller inexistente o 409 con `{"codigo": "CUENTA_EXISTENTE"}` o `{"codigo": "SIN_CUPOS"}`. En la demo, el 409 por cuenta existente permite observar la regla; en el sistema real conviene responder sin confirmar a terceros que un DNI o correo ya está inscrito. [Guía OWASP para servicios REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html)

### Paso 4 · Frontend React (diapositiva 11)

Abrir `src/features/inscripciones/` y conectar el envío del formulario con el cliente de la API. Organizar el código por funcionalidad y mantener los archivos cerca del código que los usa.

| Archivo | Qué mostrar en vivo |
|---|---|
| `features/catalogo/api.ts` | Cargar conferencias y talleres y mostrar estados de carga, vacío o error. |
| `features/inscripciones/api.ts` | Encapsular el POST y traducir el estado HTTP y el `codigo` a un resultado tipado; evitar llamadas HTTP dispersas por los componentes. |
| `features/inscripciones/CampoDni.tsx` | El botón «Escanear DNI» enfoca un campo de captura. Interceptar Enter para impedir el envío automático, procesar el formato ensayado y descartar la lectura cruda. Mostrar el número reconocido para revisión. La alternativa manual usa un campo de texto con `inputMode="numeric"`, no `type="number"`, para conservar los ceros iniciales. |
| `features/inscripciones/SelectorCategoria.tsx` | Mostrar el campo de código universitario solo para Estudiante y actualizar los precios mostrados al cambiar de categoría. |
| `features/inscripciones/SelectorTaller.tsx` | Listar los talleres con fecha, cupos disponibles y precio; deshabilitar los agotados. Mostrar el total como referencia: el monto válido es el que devuelve el servidor. |
| `features/inscripciones/FormularioInscripcion.tsx` | Usar campos etiquetados, aviso de finalidad de los datos, validación de formato, botón con estado pendiente y mensajes accesibles. Mantener el formulario editable tras un error. |
| `pages/RegistroPage.tsx` | Componer catálogo y formulario. Mostrar el monto y el estado «pendiente de pago» solo después de la respuesta exitosa. |

### Paso 5 · Probar desde React (diapositiva 12)

1. Elegir la categoría *Estudiante*.
2. Escanear la etiqueta ficticia y verificar que el DNI conserva el cero inicial y que todavía no se envió ningún POST.
3. Completar los datos y elegir «PROGRAMACIÓN DE RED - SDN» (un cupo disponible en la copia de ensayo).
4. Pulsar «Confirmar inscripción».
5. Mostrar el 201 en la pestaña Red, el monto de S/ 50,00 calculado por el servidor y el taller que pasa a «agotado» al recargar el catálogo.
6. Repetir con el mismo DNI: debe llegar un 409 por cuenta existente.

### Paso 6 · Prueba independiente y decisión (diapositiva 12)

1. Pedir al agente de pruebas un caso derivado de RF-04 y contrastarlo con la prueba de integración preparada.
2. Ejecutar la prueba preparada contra PostgreSQL: crea su propio taller con un cupo y dispara a la vez las solicitudes de dos participantes ficticios distintos.
3. Comparar las respuestas como conjunto: un 201 y un 409 «sin cupos», en cualquier orden.
4. Consultar la base: `ocupados` es igual a `cupos`, hay una sola fila en `inscripcion_taller` y el participante rechazado no quedó registrado.
5. Decidir: si falla cualquier condición, el ingeniero devuelve el cambio.
6. Recuperar la respuesta a la pregunta de apertura del paso 1.

### Paso 7 · CI/CD y posdespliegue (diapositiva 12)

1. Proyectar el flujo siguiente y mostrar la secuencia preparada.
2. CI compila Java y React, ejecuta pruebas y comprueba las migraciones en una base temporal.
3. Tras aprobar, CD publica el artefacto versionado en el entorno de ensayo.
4. En ese entorno, comprobar la versión activa, cargar el catálogo desde el navegador e inscribir un participante sintético en un taller reservado para pruebas.

```mermaid
flowchart TD
    A["El ingeniero acuerda requerimientos y criterios"] --> B["Elige diseño, arquitectura y tecnología"]
    B --> C["Agente de desarrollo propone el cambio"]
    B --> D["Agente de pruebas deriva casos de los criterios"]
    C --> E["CI compila y ejecuta las pruebas"]
    D --> E
    E --> F{"¿El ingeniero aprueba la evidencia?"}
    F -- "Falla el cambio" --> C
    F -- "Falta cobertura" --> D
    F -- "Aprueba" --> G["CD despliega y verifica el servicio"]
    G --> H{"¿Pasan las pruebas posdespliegue?"}
    H -- "Sí" --> I["Registrar la entrega y monitorear"]
    H -- "No" --> J["Detener y recuperar"]
```

> Si solo se muestra el guion del pipeline, presentarlo como paso previsto y distinguirlo de los resultados observados en vivo.

### Paso 8 · Cierre

«Dos personas confirmaron a la vez el último cupo. El navegador mostró el resultado de cada una y PostgreSQL entregó el cupo a una sola. ¿Qué parte atribuirían a React, cuál al caso de uso y cuál a la base de datos?».

### Cuadro resumen · Desarrollo con IA supervisado y sin supervisión profesional

Material de apoyo para el paso 7 y la ronda de preguntas. Si hay oportunidad, comentar solo la fila de criterios de aprobación. En este cuadro, *supervisión* se refiere a la intervención profesional en las decisiones y la evaluación del software. Ambos enfoques pueden automatizar pruebas y despliegues.

| Etapa | Desarrollo con IA supervisado | Desarrollo con IA sin supervisión profesional |
|---|---|---|
| **Requerimiento** | El ingeniero acuerda con el usuario la regla de negocio, las excepciones y el resultado esperado. | El agente interpreta la solicitud inicial. Una ambigüedad puede trasladarse al código y a las pruebas. |
| **Diseño, arquitectura y tecnología** | El ingeniero compara opciones y justifica la elección según las restricciones, el mantenimiento y la capacidad del equipo. | El agente selecciona una solución según el contexto disponible. Su compatibilidad con las restricciones del proyecto queda pendiente de validación. |
| **Generación de código** | La IA propone el cambio en una rama. Una persona revisa la lógica, los permisos y el alcance de la modificación. | El cambio puede integrarse al pasar los controles automáticos configurados. Un supuesto incorrecto puede superar esos controles. |
| **Automatización de pruebas** | La IA genera y ejecuta pruebas. El ingeniero contrasta los casos y sus resultados esperados con el requisito, incluidos los casos de error. | La IA también puede ejecutar pruebas de regresión. Si genera pruebas a partir de su propia solución, estas pueden reproducir la misma interpretación equivocada. |
| **Criterios de aprobación** | El ingeniero fija los criterios antes de programar. Revisa la evidencia y decide si corresponde aprobar, corregir o ampliar las pruebas. | La aprobación depende de reglas automáticas o de la evaluación del agente. Un requisito ausente de las reglas puede quedar sin comprobar. |
| **Integración y despliegue (CI/CD)** | El pipeline compila, prueba y despliega automáticamente según una política de promoción definida por el equipo. | El pipeline también puede automatizar toda la entrega. La promoción se produce al cumplirse sus condiciones, sin revisión profesional del cambio. |
| **Pruebas posdespliegue** | Se comprueban la versión activa y una operación representativa. Hay un responsable para evaluar anomalías y decidir la recuperación. | El monitoreo puede detectar fallos y revertir versiones según reglas predefinidas. Un error de negocio fuera de esas reglas puede pasar inadvertido. |
