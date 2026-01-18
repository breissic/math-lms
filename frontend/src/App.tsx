import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './auth';
import { Login } from './pages/Login';
import { TeacherDashboard } from './pages/TeacherDashboard';
import { TeacherClass } from './pages/TeacherClass';
import { StudentHome } from './pages/StudentHome';
import { StudentAssignment } from './pages/StudentAssignment';

function ProtectedRoute({ children, role }: { children: React.ReactNode; role?: string }) {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="p-8">Loading...</div>;
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to={user.role === 'teacher' ? '/teacher' : '/student'} />;
  
  return <>{children}</>;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="p-8">Loading...</div>;
  
  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to={user.role === 'teacher' ? '/teacher' : '/student'} /> : <Login />} />
      
      <Route path="/teacher" element={<ProtectedRoute role="teacher"><TeacherDashboard /></ProtectedRoute>} />
      <Route path="/teacher/classes/:classId" element={<ProtectedRoute role="teacher"><TeacherClass /></ProtectedRoute>} />
      
      <Route path="/student" element={<ProtectedRoute role="student"><StudentHome /></ProtectedRoute>} />
      <Route path="/student/assignments/:assignmentId" element={<ProtectedRoute role="student"><StudentAssignment /></ProtectedRoute>} />
      
      <Route path="/" element={<Navigate to="/login" />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-gray-50">
          <AppRoutes />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}
