import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import api from '../../api/axios';
import {
    HomeIcon, UsersIcon, ClockIcon, CalendarIcon,
    CurrencyDollarIcon, ChatBubbleLeftRightIcon, BuildingOfficeIcon,
    SunIcon, ChartBarIcon, UserCircleIcon, BellIcon, Bars3Icon,
    XMarkIcon, ArrowRightOnRectangleIcon, DocumentTextIcon
} from '@heroicons/react/24/outline';

const navItems = [
    { to: '/dashboard', icon: HomeIcon, label: 'Dashboard' },
    { to: '/attendance', icon: ClockIcon, label: 'Attendance' },
    { to: '/leave', icon: CalendarIcon, label: 'Leave' },
    { to: '/salary-slip', icon: DocumentTextIcon, label: 'Salary Slips' },
    { to: '/chat', icon: ChatBubbleLeftRightIcon, label: 'Chat' },
    { to: '/performance', icon: ChartBarIcon, label: 'Performance' },
    { to: '/profile', icon: UserCircleIcon, label: 'My Profile' },
];

const adminItems = [
    { to: '/employees', icon: UsersIcon, label: 'Employees' },
    { to: '/departments', icon: BuildingOfficeIcon, label: 'Departments' },
    { to: '/payroll', icon: CurrencyDollarIcon, label: 'Payroll' },
    { to: '/holidays', icon: SunIcon, label: 'Holidays' },
];

export default function Layout() {
    const { user, logout, isHR } = useAuthStore();
    const navigate = useNavigate();
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [showNotifs, setShowNotifs] = useState(false);
    const [unreadCount, setUnreadCount] = useState(0);

    useEffect(() => {
        loadNotifications();
    }, []);

    const loadNotifications = async () => {
        try {
            const res = await api.get('/notifications');
            setNotifications(res.data.data || []);
            setUnreadCount((res.data.data || []).filter(n => !n.is_read).length);
        } catch {}
    };

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const markAllRead = async () => {
        await api.post('/notifications/read-all');
        setUnreadCount(0);
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    };

    const items = isHR() ? [...navItems, ...adminItems] : navItems;

    return (
        <div className="flex h-screen bg-gray-100 overflow-hidden">
            {/* Sidebar Overlay */}
            {sidebarOpen && (
                <div className="fixed inset-0 z-20 bg-black bg-opacity-50 lg:hidden" onClick={() => setSidebarOpen(false)} />
            )}

            {/* Sidebar */}
            <aside className={`fixed inset-y-0 left-0 z-30 w-64 bg-slate-900 transform transition-transform duration-200 ease-in-out lg:static lg:translate-x-0 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                <div className="flex flex-col h-full">
                    <div className="flex items-center justify-between px-6 py-5 border-b border-slate-700">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
                                <span className="text-white font-bold text-sm">H</span>
                            </div>
                            <span className="text-white font-bold text-lg">HRM Platform</span>
                        </div>
                        <button className="lg:hidden text-slate-400" onClick={() => setSidebarOpen(false)}>
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </div>

                    <nav className="flex-1 px-4 py-6 space-y-1 overflow-y-auto">
                        {items.map(({ to, icon: Icon, label }) => (
                            <NavLink key={to} to={to} onClick={() => setSidebarOpen(false)}
                                className={({ isActive }) => `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white hover:bg-slate-800'}`}>
                                <Icon className="w-5 h-5 flex-shrink-0" />
                                {label}
                            </NavLink>
                        ))}
                    </nav>

                    <div className="px-4 py-4 border-t border-slate-700">
                        <div className="flex items-center gap-3 mb-3">
                            <div className="w-9 h-9 rounded-full bg-indigo-500 flex items-center justify-center text-white text-sm font-medium flex-shrink-0">
                                {user?.name?.[0]?.toUpperCase()}
                            </div>
                            <div className="min-w-0">
                                <p className="text-white text-sm font-medium truncate">{user?.name}</p>
                                <p className="text-slate-400 text-xs truncate">{user?.roles?.[0]?.name}</p>
                            </div>
                        </div>
                        <button onClick={handleLogout} className="flex items-center gap-2 text-slate-400 hover:text-white text-sm w-full px-2 py-1.5 rounded hover:bg-slate-800 transition-colors">
                            <ArrowRightOnRectangleIcon className="w-4 h-4" />
                            Sign out
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">
                {/* Header */}
                <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between flex-shrink-0">
                    <button className="lg:hidden p-1 rounded text-gray-500 hover:text-gray-700" onClick={() => setSidebarOpen(true)}>
                        <Bars3Icon className="w-6 h-6" />
                    </button>

                    <div className="flex items-center gap-4 ml-auto">
                        <div className="relative">
                            <button onClick={() => setShowNotifs(!showNotifs)} className="relative p-2 text-gray-500 hover:text-gray-700 rounded-full hover:bg-gray-100">
                                <BellIcon className="w-5 h-5" />
                                {unreadCount > 0 && (
                                    <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
                                        {unreadCount > 9 ? '9+' : unreadCount}
                                    </span>
                                )}
                            </button>
                            {showNotifs && (
                                <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-lg z-50">
                                    <div className="flex items-center justify-between px-4 py-3 border-b">
                                        <span className="font-semibold text-sm">Notifications</span>
                                        <button onClick={markAllRead} className="text-xs text-indigo-600 hover:underline">Mark all read</button>
                                    </div>
                                    <div className="max-h-64 overflow-y-auto">
                                        {notifications.length === 0 ? (
                                            <p className="text-center text-gray-500 py-6 text-sm">No notifications</p>
                                        ) : notifications.map(n => (
                                            <div key={n.id} className={`px-4 py-3 border-b last:border-0 hover:bg-gray-50 ${!n.is_read ? 'bg-indigo-50' : ''}`}>
                                                <p className="text-sm font-medium text-gray-800">{n.title}</p>
                                                <p className="text-xs text-gray-500 mt-0.5">{n.message}</p>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium text-sm">
                                {user?.name?.[0]?.toUpperCase()}
                            </div>
                            <span className="text-sm font-medium text-gray-700 hidden sm:block">{user?.name}</span>
                        </div>
                    </div>
                </header>

                {/* Page Content */}
                <main className="flex-1 overflow-y-auto p-6">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
