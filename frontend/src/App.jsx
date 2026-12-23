import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PortalLayout } from './layouts/PortalLayout';
import { LoginPage } from './pages/LoginPage';
import { StudentRegisterPage } from './pages/StudentRegisterPage';
import { TeacherRegisterPage } from './pages/TeacherRegisterPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { SubjectSelectionPage } from './pages/SubjectSelectionPage';
import { AssessmentInterfacePage } from './pages/AssessmentInterfacePage';
import { AssessmentResultsPage } from './pages/AssessmentResultsPage';
import { StudentProgressPage } from './pages/StudentProgressPage';
import { ConceptMasteryPage } from './pages/ConceptMasteryPage';
import { AssessmentHistoryPage } from './pages/AssessmentHistoryPage';
import { StudentProfilePage } from './pages/StudentProfilePage';
import { TeacherDashboardPage } from './pages/TeacherDashboardPage';
import { TeacherStudentsPage } from './pages/TeacherStudentsPage';
import { TeacherStudentProfilePage } from './pages/TeacherStudentProfilePage';
import { TeacherAnalyticsPage } from './pages/TeacherAnalyticsPage';

function ProtectedRoute({ role, children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  if (role && user.role !== role) {
    return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
  }
  return <PortalLayout>{children}</PortalLayout>;
}

function HomeRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <div className="min-h-screen flex items-center justify-center text-slate-500">Loading...</div>;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'teacher' ? '/teacher/dashboard' : '/student/dashboard'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomeRedirect />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register/student" element={<StudentRegisterPage />} />
          <Route path="/register/teacher" element={<TeacherRegisterPage />} />

          {/* Student Portal */}
          <Route
            path="/student/dashboard"
            element={
              <ProtectedRoute role="student">
                <StudentDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/subjects"
            element={
              <ProtectedRoute role="student">
                <SubjectSelectionPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/assessment/:assessmentId"
            element={
              <ProtectedRoute role="student">
                <AssessmentInterfacePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/assessment/:assessmentId/results"
            element={
              <ProtectedRoute role="student">
                <AssessmentResultsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/progress"
            element={
              <ProtectedRoute role="student">
                <StudentProgressPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/mastery"
            element={
              <ProtectedRoute role="student">
                <ConceptMasteryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/history"
            element={
              <ProtectedRoute role="student">
                <AssessmentHistoryPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/student/profile"
            element={
              <ProtectedRoute role="student">
                <StudentProfilePage />
              </ProtectedRoute>
            }
          />

          {/* Teacher Portal */}
          <Route
            path="/teacher/dashboard"
            element={
              <ProtectedRoute role="teacher">
                <TeacherDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/students"
            element={
              <ProtectedRoute role="teacher">
                <TeacherStudentsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/students/:studentId"
            element={
              <ProtectedRoute role="teacher">
                <TeacherStudentProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/teacher/analytics"
            element={
              <ProtectedRoute role="teacher">
                <TeacherAnalyticsPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
