import { Link, Route, Routes } from 'react-router-dom';
import { Marco } from './components/Marco';
import { AdminPage } from './pages/AdminPage';
import { ConferenciasPage } from './pages/ConferenciasPage';
import { RegistroPage } from './pages/RegistroPage';

export function App() {
  return (
    <Routes>
      <Route element={<Marco />}>
        <Route index element={<ConferenciasPage />} />
        <Route path="registro" element={<RegistroPage />} />
        <Route path="gestion" element={<AdminPage />} />
        <Route
          path="*"
          element={
            <div className="mx-auto max-w-lg px-4 py-24 text-center">
              <h1 className="text-2xl font-bold text-primary">Página no encontrada</h1>
              <Link to="/" className="btn btn-primario mt-6">
                Ir a conferencias
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
