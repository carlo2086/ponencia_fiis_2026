-- Datos de DEMOSTRACIÓN. Los títulos, expositores e instructores son marcadores de posición:
-- reemplazar por los datos del Anexo A de la guía (sitio oficial, 26/11/2026) o, mejor,
-- cargarlos desde el panel de gestión.
INSERT INTO pase (categoria, precio) VALUES
  ('ESTUDIANTE', 20.00),
  ('PUBLICO_GENERAL', 30.00);

INSERT INTO conferencia (titulo, expositor, fecha) VALUES
  ('Ponencia de ejemplo 1', 'Expositor de ejemplo 1', DATE '2026-12-01'),
  ('Ponencia de ejemplo 2', 'Expositor de ejemplo 2', DATE '2026-12-01'),
  ('Ponencia de ejemplo 3', 'Expositor de ejemplo 3', DATE '2026-12-01'),
  ('Ponencia de ejemplo 4', 'Expositor de ejemplo 4', DATE '2026-12-02'),
  ('Ponencia de ejemplo 5', 'Expositor de ejemplo 5', DATE '2026-12-02'),
  ('Ponencia de ejemplo 6', 'Expositor de ejemplo 6', DATE '2026-12-02');

INSERT INTO taller (titulo, instructores, fecha, cupos, ocupados, precio_estudiante, precio_publico) VALUES
  ('Taller de ejemplo 1', 'Instructor de ejemplo 1', DATE '2026-12-01', 30, 0, 30.00, 40.00),
  ('Taller de ejemplo 2', 'Instructor de ejemplo 2', DATE '2026-12-01', 30, 0, 30.00, 40.00),
  ('Taller de ejemplo 3', 'Instructor de ejemplo 3', DATE '2026-12-02', 30, 0, 30.00, 40.00),
  -- Taller de ensayo con un solo cupo disponible (usado en la demostración)
  ('PROGRAMACIÓN DE RED - SDN', 'Instructores de ejemplo', DATE '2026-12-01', 30, 29, 30.00, 40.00);
