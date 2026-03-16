import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SiteSettingsProvider } from './context/SiteSettingsContext';
import Layout from './components/layout/Layout';
import AdminLayout from './components/admin/AdminLayout';
import HomePage from './pages/HomePage';
import ServicesPage from './pages/ServicesPage';
import ServiceDetailPage from './pages/ServiceDetailPage';
import AboutPage from './pages/AboutPage';
import ContactPage from './pages/ContactPage';
import DynamicPage from './pages/DynamicPage';
import CataloguePage from './pages/CataloguePage';
import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminSliders from './pages/admin/AdminSliders';
import AdminPages from './pages/admin/AdminPages';
import AdminServices from './pages/admin/AdminServices';
import AdminSettings from './pages/admin/AdminSettings';
import AdminDebug from './pages/admin/AdminDebug';
import AdminResources from './pages/admin/AdminResources';
import AdminStock from './pages/admin/AdminStock';
import AdminCatalogue from './pages/admin/AdminCatalogue';
import AdminFullCatalogue from './pages/admin/AdminFullCatalogue';
import AdminHeadScripts from './pages/admin/AdminHeadScripts';
import AdminSitemap from './pages/admin/AdminSitemap';
import AdminQuotes from './pages/admin/AdminQuotes';
import ProductDetailPage from './pages/ProductDetailPage';
import FAQPage from './pages/FAQPage';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100">
        <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!user) return <Navigate to="/admin" replace />;

  return <>{children}</>;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  return (
    <ProtectedRoute>
      <AdminLayout>{children}</AdminLayout>
    </ProtectedRoute>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={<Layout><HomePage /></Layout>} />
      <Route path="/services" element={<Layout><ServicesPage /></Layout>} />
      <Route path="/services/:slug" element={<Layout><ServiceDetailPage /></Layout>} />
      <Route path="/catalogue" element={<Layout><CataloguePage /></Layout>} />
      <Route path="/catalogue/:modelCode" element={<Layout><ProductDetailPage /></Layout>} />
      <Route path="/about" element={<Layout><AboutPage /></Layout>} />
      <Route path="/contact" element={<Layout><ContactPage /></Layout>} />
      <Route path="/faq" element={<Layout><FAQPage /></Layout>} />
      <Route path="/page/:slug" element={<Layout><DynamicPage /></Layout>} />

      <Route path="/admin" element={user ? <Navigate to="/admin/dashboard" replace /> : <AdminLogin />} />
      <Route path="/admin/dashboard" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
      <Route path="/admin/quotes" element={<AdminRoute><AdminQuotes /></AdminRoute>} />
      <Route path="/admin/sliders" element={<AdminRoute><AdminSliders /></AdminRoute>} />
      <Route path="/admin/pages" element={<AdminRoute><AdminPages /></AdminRoute>} />
      <Route path="/admin/services" element={<AdminRoute><AdminServices /></AdminRoute>} />
      <Route path="/admin/catalogue" element={<AdminRoute><AdminCatalogue /></AdminRoute>} />
      <Route path="/admin/full-catalogue" element={<AdminRoute><AdminFullCatalogue /></AdminRoute>} />
      <Route path="/admin/resources" element={<AdminRoute><AdminResources /></AdminRoute>} />
      <Route path="/admin/stock" element={<AdminRoute><AdminStock /></AdminRoute>} />
      <Route path="/admin/settings" element={<AdminRoute><AdminSettings /></AdminRoute>} />
      <Route path="/admin/head-scripts" element={<AdminRoute><AdminHeadScripts /></AdminRoute>} />
      <Route path="/admin/sitemap" element={<AdminRoute><AdminSitemap /></AdminRoute>} />
      <Route path="/admin/debug" element={<AdminRoute><AdminDebug /></AdminRoute>} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SiteSettingsProvider>
          <AppRoutes />
        </SiteSettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
