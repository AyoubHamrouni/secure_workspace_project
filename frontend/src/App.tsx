import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './layouts/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import WorkspaceDetail from './pages/WorkspaceDetail';
import ModuleLocked from './pages/ModuleLocked';
import SystemParams from './pages/SystemParams';
import CyberErrorBoundary from './components/CyberErrorBoundary';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<CyberErrorBoundary><Layout /></CyberErrorBoundary>}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/workspace/:id" element={<WorkspaceDetail />} />
              <Route path="/vaults" element={<ModuleLocked moduleName="Secure Vaults" />} />
              <Route path="/relays" element={<ModuleLocked moduleName="Data Relays" />} />
              <Route path="/params" element={<SystemParams />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
