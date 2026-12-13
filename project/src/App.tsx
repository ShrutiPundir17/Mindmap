import { Routes, Route, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { AppProvider } from './contexts/AppContext';
import AuthForm from './components/AuthForm';
import Layout from './components/Layout';
import ErrorBoundary from './components/ErrorBoundary';
import PublicPage from './components/PublicPage';
import MoodDot from './components/MoodDot';
import NeedsData from './components/NeedsData';
import ResetPassword from './components/ResetPassword';
import Dashboard from './pages/Dashboard';
import Chat from './pages/Chat';
import MoodTracker from './pages/MoodTracker';
import HabitBuilder from './pages/HabitBuilder';
import SupportRooms from './pages/SupportRooms';
import Emergency from './pages/Emergency';
import Privacy from './pages/Privacy';
import Profile from './pages/Profile';

function AppContent() {
  const { state } = useAuth();
  const { pathname } = useLocation();

  // Open to everyone, and shown without waiting for the server.
  if (!state.isAuthenticated) {
    if (pathname === '/emergency') return <PublicPage title="Crisis support"><Emergency /></PublicPage>;
    if (pathname === '/privacy') return <PublicPage title="Privacy policy"><Privacy /></PublicPage>;
  }

  if (state.isLoading) {
    return (
      <div className="loading" role="status">
        <MoodDot score={8} size={72} />
        Loading MindMate...
      </div>
    );
  }

  if (!state.isAuthenticated) {
    return <AuthForm />;
  }

  if (state.isResettingPassword) {
    return <ResetPassword />;
  }

  return (
    <AppProvider key={state.user!.id}>
      <Layout>
        <ErrorBoundary key={pathname}>
          <Routes>
            <Route path="/" element={<NeedsData><Dashboard /></NeedsData>} />
            <Route path="/chat" element={<Chat />} />
            <Route path="/mood" element={<NeedsData><MoodTracker /></NeedsData>} />
            <Route path="/habits" element={<NeedsData><HabitBuilder /></NeedsData>} />
            <Route path="/support" element={<SupportRooms />} />
            <Route path="/emergency" element={<Emergency />} />
            <Route path="/profile" element={<NeedsData><Profile /></NeedsData>} />
            <Route path="/privacy" element={<Privacy />} />
          </Routes>
        </ErrorBoundary>
      </Layout>
    </AppProvider>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
