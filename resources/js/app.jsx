import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import '../css/app.css';
import useAuthStore from './store/authStore';
import Layout from './components/layout/Layout';
import LoginPage from './pages/LoginPage';
import Dashboard from './pages/Dashboard';
import EmployeesPage from './pages/EmployeesPage';
import AttendancePage from './pages/AttendancePage';
import LeavePage from './pages/LeavePage';
import PayrollPage from './pages/PayrollPage';
import ChatPage from './pages/ChatPage';
import ProfilePage from './pages/ProfilePage';
import DepartmentsPage from './pages/DepartmentsPage';
import HolidaysPage from './pages/HolidaysPage';
import PerformancePage from './pages/PerformancePage';
import SalarySlipPage from './pages/SalarySlipPage';

function PrivateRoute({ children }) {
    const { isAuthenticated } = useAuthStore();
    return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function PublicRoute({ children }) {
    const { isAuthenticated } = useAuthStore();
    return !isAuthenticated ? children : <Navigate to="/dashboard" replace />;
}

function App() {
    return (
        <BrowserRouter>
            <Toaster position="top-right" toastOptions={{ duration: 4000 }} />
            <Routes>
                <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
                <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
                    <Route index element={<Navigate to="/dashboard" replace />} />
                    <Route path="dashboard" element={<Dashboard />} />
                    <Route path="employees" element={<EmployeesPage />} />
                    <Route path="attendance" element={<AttendancePage />} />
                    <Route path="leave" element={<LeavePage />} />
                    <Route path="payroll" element={<PayrollPage />} />
                    <Route path="salary-slip" element={<SalarySlipPage />} />
                    <Route path="chat" element={<ChatPage />} />
                    <Route path="departments" element={<DepartmentsPage />} />
                    <Route path="holidays" element={<HolidaysPage />} />
                    <Route path="performance" element={<PerformancePage />} />
                    <Route path="profile" element={<ProfilePage />} />
                </Route>
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
        </BrowserRouter>
    );
}

const container = document.getElementById('app');
if (container) {
    createRoot(container).render(<App />);
}
