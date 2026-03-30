import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Layout from "./layouts/Layout";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import WorkspaceDetail from "./pages/WorkspaceDetail";
import SystemParams from "./pages/SystemParams";
import Vaults from "./pages/Vaults";
import Relays from "./pages/Relays";
import NexusCore from "./pages/NexusCore";
import CyberErrorBoundary from "./components/CyberErrorBoundary";
import { UIProvider } from "./context/UIContext";
import { ToastProvider } from "./context/ToastContext";
import TacticalToast from "./components/TacticalToast";

import Security from "./pages/Security";

function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <UIProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />

              <Route element={<ProtectedRoute />}>
                <Route
                  element={
                    <CyberErrorBoundary>
                      <Layout />
                    </CyberErrorBoundary>
                  }
                >
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/workspace/:id" element={<WorkspaceDetail />} />
                  <Route path="/vaults" element={<Vaults />} />
                  <Route path="/relays" element={<Relays />} />
                  <Route path="/params" element={<SystemParams />} />
                  <Route path="/security" element={<Security />} />
                  <Route path="/nexus" element={<NexusCore />} />
                </Route>
              </Route>

              <Route path="/" element={<Navigate to="/dashboard" replace />} />
            </Routes>
            <TacticalToast />
          </UIProvider>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
