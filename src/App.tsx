import { Link, Navigate, Route, Routes } from 'react-router-dom';
import { CatalogPage } from './pages/CatalogPage';
import { ApplicationDetailPage } from './pages/ApplicationDetailPage';
import { SearchPage } from './pages/SearchPage';

export function App() {
  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="app-header__inner">
          <Link to="/" className="app-header__brand">
            Ativos de Aplicação
          </Link>
          <span className="app-header__sub">
            Catálogo e Ingestão · Mock de demonstração
          </span>
        </div>
      </header>
      <main className="app-main">
        <Routes>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/app/:id" element={<ApplicationDetailPage />} />
          <Route path="/app/:id/consulta" element={<SearchPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
