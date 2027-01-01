import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthProvider';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { LoginPage } from './pages/LoginPage';
import { HomePage } from './pages/HomePage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<ProtectedRoute />}>
            {/* Uma página só: as abas trocam o endereço sem recarregar a casinha. */}
            <Route element={<HomePage />}>
              <Route path="/" />
              <Route path="/bilhetes" />
              <Route path="/carinhos" />
              <Route path="/humor" />
              <Route path="/presentes" />
              <Route path="/loja" />
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
