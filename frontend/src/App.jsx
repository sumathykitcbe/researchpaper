import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import ProtectedRoute from './routes/ProtectedRoute';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Toast from './components/Toast';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import BrowsePapersPage from './pages/BrowsePapersPage';
import PaperDetailsPage from './pages/PaperDetailsPage';
import DashboardPage from './pages/DashboardPage';
import UploadPaperPage from './pages/UploadPaperPage';
import MyPapersPage from './pages/MyPapersPage';
import AssignedPapersPage from './pages/AssignedPapersPage';
import SubmitReviewPage from './pages/SubmitReviewPage';
import ProfilePage from './pages/ProfilePage';
import AdminDashboard from './pages/admin/AdminDashboard';
import ManageUsersPage from './pages/admin/ManageUsersPage';
import UserDetailsPage from './pages/admin/UserDetailsPage';
import ManagePapersPage from './pages/admin/ManagePapersPage';
import AssignReviewersPage from './pages/admin/AssignReviewersPage';

function App() {
  return (
    <Router>
      <AuthProvider>
        <ToastProvider>
          <div className="flex flex-col min-h-screen">
            <Navbar />
            <main className="flex-1">
              <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/papers" element={<BrowsePapersPage />} />

                <Route
                  path="/papers/:id"
                  element={
                    <ProtectedRoute>
                      <PaperDetailsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute>
                      <DashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/upload"
                  element={
                    <ProtectedRoute>
                      <UploadPaperPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/my-papers"
                  element={
                    <ProtectedRoute>
                      <MyPapersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/assigned-papers"
                  element={
                    <ProtectedRoute>
                      <AssignedPapersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/review/:id"
                  element={
                    <ProtectedRoute>
                      <SubmitReviewPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute adminOnly>
                      <AdminDashboard />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute adminOnly>
                      <ManageUsersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users/:userId"
                  element={
                    <ProtectedRoute adminOnly>
                      <UserDetailsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/papers"
                  element={
                    <ProtectedRoute adminOnly>
                      <ManagePapersPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/assign-reviewers"
                  element={
                    <ProtectedRoute adminOnly>
                      <AssignReviewersPage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>
            <Footer />
            <Toast />
          </div>
        </ToastProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
