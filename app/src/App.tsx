import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { BlogList } from './pages/BlogList';
import { BlogDetail } from './pages/BlogDetail';
import { Login } from './pages/Login';
import { StaffList } from './pages/StaffList';
import { StaffEditor } from './pages/StaffEditor';
import { StaffUsers } from './pages/StaffUsers';
import { MarketingMaterials } from './pages/MarketingMaterials';

// React Router keeps the browser's scroll position across client-side
// navigations, so clicking a link far down a long page (e.g. an article
// list) can land you scrolled to the same spot on the next page instead of
// the top. This resets scroll to the top on every route change.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ScrollToTop />
        <Header />
        <Routes>
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<BlogDetail />} />
          <Route path="/login" element={<Login />} />
          <Route path="/staff" element={<ProtectedRoute><StaffList /></ProtectedRoute>} />
          <Route path="/staff/new" element={<ProtectedRoute><StaffEditor /></ProtectedRoute>} />
          <Route path="/staff/edit/:id" element={<ProtectedRoute><StaffEditor /></ProtectedRoute>} />
          <Route path="/staff/users" element={<ProtectedRoute adminOnly><StaffUsers /></ProtectedRoute>} />
          <Route path="/staff/marketing" element={<ProtectedRoute><MarketingMaterials /></ProtectedRoute>} />
        </Routes>
        <Footer />
      </AuthProvider>
    </BrowserRouter>
  );
}
