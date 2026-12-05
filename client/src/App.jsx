import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import MyComplaints from './pages/MyComplaints.jsx';
import NewComplaint from './pages/NewComplaint.jsx';
import Complaint from './pages/Complaint.jsx';
import Queue from './pages/Queue.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Officers from './pages/Officers.jsx';

const home = (user) => (user.role === 'citizen' ? '/my' : '/queue');

function Guard({ roles, children }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={home(user)} replace />;
  return children;
}

function Landing() {
  const { user, ready } = useAuth();
  if (!ready) return null;
  return <Navigate to={user ? home(user) : '/login'} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Layout />}>
        <Route path="/my" element={<Guard roles={['citizen']}><MyComplaints /></Guard>} />
        <Route path="/new" element={<Guard roles={['citizen']}><NewComplaint /></Guard>} />
        <Route path="/queue" element={<Guard roles={['officer', 'admin']}><Queue /></Guard>} />
        <Route path="/dashboard" element={<Guard roles={['admin']}><Dashboard /></Guard>} />
        <Route path="/officers" element={<Guard roles={['admin']}><Officers /></Guard>} />
        <Route path="/complaints/:id" element={<Guard><Complaint /></Guard>} />
      </Route>
      <Route path="*" element={<Landing />} />
    </Routes>
  );
}
