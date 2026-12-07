import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import PhoneFlow from './pages/PhoneFlow.jsx';
import ProjectorScreen from './pages/ProjectorScreen.jsx';
import AdminPage from './pages/AdminPage.jsx';

function AppRouter() {
  const [pathname, setPathname] = useState(() => window.location.pathname);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (pathname === '/screen' || pathname === '/screen/') {
      document.title = 'Live Hall Screen | Subsidy360 Live @ Praxis';
    } else if (pathname === '/admin' || pathname === '/admin/') {
      document.title = 'Organiser Admin | Subsidy360 Live @ Praxis';
    } else {
      document.title = 'One Family, Four Schemes | Subsidy360 Live @ Praxis';
    }
  }, [pathname]);

  if (pathname === '/screen' || pathname === '/screen/') {
    return <ProjectorScreen />;
  }
  if (pathname === '/admin' || pathname === '/admin/') {
    return <AdminPage />;
  }
  return <PhoneFlow />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary>
      <AppRouter />
    </ErrorBoundary>
  </React.StrictMode>
);
