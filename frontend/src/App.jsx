import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { NotificationProvider } from './context/NotificationContext';
import PrivateRoute from './components/PrivateRoute';
import AdminRoute from './components/AdminRoute';
import ExtensionRoute from './components/ExtensionRoute';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Contact from './pages/Contact';
import ResetPassword from './pages/ResetPassword';
import VerifyEmail from './pages/VerifyEmail';
import FarmerDashboard from './pages/FarmerDashboard';
import MarketPrices from './pages/MarketPrices';
import Weather from './pages/Weather';
import Forum from './pages/Forum';
import ForumPost from './pages/ForumPost';
import AdminDashboard from './pages/AdminDashboard';
import ManageUsers from './pages/admin/ManageUsers';
import ManageOfficers from './pages/admin/ManageOfficers';
import Analytics from './pages/admin/Analytics';
import ExtensionSMSLogs from './pages/extension/SMSLogs';
import ExtensionDashboard from './pages/ExtensionDashboard';
import ManageAdvice from './pages/extension/ManageAdvice';
import ManageQuestions from './pages/extension/ManageQuestions';
import ExtensionManageCropsAndPrices from './pages/extension/ManageCropsAndPrices';
import ExtensionManageWeatherAlerts from './pages/extension/ManageWeatherAlerts';
import FarmerAdvice from './pages/FarmerAdvice';
import FarmerQuestions from './pages/FarmerQuestions';
import Profile from './pages/Profile';

function ScrollToTopOnAuthPages() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (pathname === '/login' || pathname === '/register') {
      const startY = window.scrollY;
      const durationMs = 450;
      const startTime = performance.now();
      let animationFrameId;

      const easeInOutCubic = (t) => (
        t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
      );

      const animate = (now) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / durationMs, 1);
        const eased = easeInOutCubic(progress);
        const nextY = startY * (1 - eased);
        window.scrollTo(0, nextY);

        if (progress < 1) {
          animationFrameId = window.requestAnimationFrame(animate);
        }
      };

      animationFrameId = window.requestAnimationFrame(animate);
      return () => window.cancelAnimationFrame(animationFrameId);
    }
  }, [pathname]);

  return null;
}

function App() {
  return (
    <AuthProvider>
      <ToastProvider>
          <NotificationProvider>
            <Router>
              <ScrollToTopOnAuthPages />
              <Routes>
                <Route path="/" element={<Home />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/reset-password/:token" element={<ResetPassword />} />
                <Route path="/verify-email/:token" element={<VerifyEmail />} />
                
                <Route path="/dashboard" element={<PrivateRoute><FarmerDashboard /></PrivateRoute>} />
                <Route path="/profile" element={<PrivateRoute><Profile /></PrivateRoute>} />
                <Route path="/prices" element={<PrivateRoute><MarketPrices /></PrivateRoute>} />
                <Route path="/weather" element={<PrivateRoute><Weather /></PrivateRoute>} />
                <Route path="/advice" element={<PrivateRoute><FarmerAdvice /></PrivateRoute>} />
                <Route path="/questions" element={<PrivateRoute><FarmerQuestions /></PrivateRoute>} />
                <Route path="/forum" element={<PrivateRoute><Forum /></PrivateRoute>} />
                <Route path="/forum/:id" element={<PrivateRoute><ForumPost /></PrivateRoute>} />
                
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
                <Route path="/admin/users" element={<AdminRoute><ManageUsers /></AdminRoute>} />
                <Route path="/admin/officers" element={<AdminRoute><ManageOfficers /></AdminRoute>} />
                <Route path="/admin/analytics" element={<AdminRoute><Analytics /></AdminRoute>} />
                
                <Route path="/extension" element={<ExtensionRoute><ExtensionDashboard /></ExtensionRoute>} />
                <Route path="/extension/advice" element={<ExtensionRoute><ManageAdvice /></ExtensionRoute>} />
                <Route path="/extension/questions" element={<ExtensionRoute><ManageQuestions /></ExtensionRoute>} />
                <Route path="/extension/crops-prices" element={<ExtensionRoute><ExtensionManageCropsAndPrices /></ExtensionRoute>} />
                <Route path="/extension/weather-alerts" element={<ExtensionRoute><ExtensionManageWeatherAlerts /></ExtensionRoute>} />
                <Route path="/extension/sms" element={<ExtensionRoute><ExtensionSMSLogs /></ExtensionRoute>} />
                
                <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </Router>
          </NotificationProvider>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
