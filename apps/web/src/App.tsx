import { useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import {
  SignedIn,
  SignedOut,
  RedirectToSignIn,
  useAuth,
} from '@clerk/clerk-react';
import { setAuthTokenGetter } from '@/lib/api';
import AppLayout from './layouts/AppLayout';
import Landing from './pages/Landing';
import SignIn from './pages/SignIn';
import SignUp from './pages/SignUp';
import Dashboard from './pages/Dashboard';
import CreateBuilding from './pages/CreateBuilding';
import Building from './pages/Building';
import CreateIssue from './pages/CreateIssue';
import JoinBuilding from './pages/JoinBuilding';
import IssueDetail from './pages/IssueDetail';
import Profile from './pages/Profile';
import BuildingSettings from './pages/BuildingSettings';
import NotFound from './pages/NotFound';
import Privacidade from './pages/legal/Privacidade';
import Termos from './pages/legal/Termos';
import RGPD from './pages/legal/RGPD';
import Onboarding from './pages/Onboarding';
import Subscribe from './pages/Subscribe';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <>
      <SignedIn>{children}</SignedIn>
      <SignedOut>
        <RedirectToSignIn />
      </SignedOut>
    </>
  );
}

function HomePage() {
  const { isSignedIn, isLoaded } = useAuth();
  if (!isLoaded) return null;
  if (isSignedIn) return <Navigate to="/dashboard" replace />;
  return <Landing />;
}

export default function App() {
  const { getToken } = useAuth();
  useEffect(() => {
    setAuthTokenGetter(() => getToken());
  }, [getToken]);

  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/sign-in/*" element={<SignIn />} />
      <Route path="/sign-up/*" element={<SignUp />} />

      {/* Legal (public) */}
      <Route path="/privacidade" element={<Privacidade />} />
      <Route path="/termos" element={<Termos />} />
      <Route path="/rgpd" element={<RGPD />} />

      <Route
        path="/onboarding"
        element={
          <ProtectedRoute>
            <Onboarding />
          </ProtectedRoute>
        }
      />

      <Route
        path="/subscribe"
        element={
          <ProtectedRoute>
            <Subscribe />
          </ProtectedRoute>
        }
      />

      <Route
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/buildings/new" element={<CreateBuilding />} />
        <Route path="/buildings/:id" element={<Building />} />
        <Route
          path="/buildings/:buildingId/issues/new"
          element={<CreateIssue />}
        />
        <Route path="/issues/:id" element={<IssueDetail />} />
        <Route path="/buildings/:id/settings" element={<BuildingSettings />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/join" element={<JoinBuilding />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
