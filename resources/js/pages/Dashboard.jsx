import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, Line, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend } from 'chart.js';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import AttendanceWidget from '../components/attendance/AttendanceWidget';

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, ArcElement, Title, Tooltip, Legend);

const StatCard = ({ title, value, sub, color, icon }) => (
    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between">
            <div>
                <p className="text-sm text-gray-500">{title}</p>
                <p className={`text-2xl font-bold mt-1 ${color}`}>{value}</p>
                {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
            </div>
            <div className={`text-3xl`}>{icon}</div>
        </div>
    </div>
);

export default function Dashboard() {
    const { isHR, user } = useAuthStore();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const endpoint = isHR() ? '/dashboard/admin' : '/dashboard/employee';
        api.get(endpoint).then(r => { setData(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;
    if (!data) return null;

    if (isHR()) {
        const { stats, attendance_trend, department_stats, announcements, recent_joiners } = data;
        const trendData = {
            labels: attendance_trend.map(t => t.date),
            datasets: [
                { label: 'Present', data: attendance_trend.map(t => t.present), borderColor: '#6366F1', backgroundColor: 'rgba(99,102,241,0.1)', fill: true, tension: 0.4 },
                { label: 'Total', data: attendance_trend.map(t => t.total), borderColor: '#E5E7EB', borderDash: [4,4], tension: 0.4 },
            ]
        };
        const deptData = {
            labels: department_stats.map(d => d.name),
            datasets: [{ data: department_stats.map(d => d.employee_count), backgroundColor: ['#6366F1','#8B5CF6','#EC4899','#F59E0B','#10B981'] }]
        };
        return (
            <div className="space-y-6">
                <div>
                    <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                    <p className="text-gray-500 text-sm">Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.name}</p>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                    <StatCard title="Total Employees" value={stats.total_employees} icon="👥" color="text-indigo-600" />
                    <StatCard title="Present Today" value={stats.present_today} icon="✅" color="text-green-600" />
                    <StatCard title="On Leave" value={stats.on_leave_today} icon="🏖️" color="text-yellow-600" />
                    <StatCard title="Absent" value={stats.absent_today} icon="❌" color="text-red-600" />
                    <StatCard title="Pending Leaves" value={stats.pending_leaves} icon="⏳" color="text-orange-600" />
                    <StatCard title="Attendance Rate" value={`${stats.attendance_rate}%`} icon="📊" color="text-blue-600" />
                </div>
                <div className="grid lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h2 className="font-semibold text-gray-800 mb-4">Attendance Trend (7 days)</h2>
                        <Line data={trendData} options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }} />
                    </div>
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h2 className="font-semibold text-gray-800 mb-4">Department Distribution</h2>
                        <Doughnut data={deptData} options={{ responsive: true, plugins: { legend: { position: 'bottom' } } }} />
                    </div>
                </div>
                <div className="grid lg:grid-cols-2 gap-6">
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h2 className="font-semibold text-gray-800 mb-4">Recent Joiners</h2>
                        <div className="space-y-3">
                            {recent_joiners.map(emp => (
                                <div key={emp.id} className="flex items-center gap-3">
                                    <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium text-sm flex-shrink-0">
                                        {emp.name[0]}
                                    </div>
                                    <div>
                                        <p className="text-sm font-medium">{emp.name}</p>
                                        <p className="text-xs text-gray-500">{emp.profile?.department?.name} • {emp.profile?.hire_date}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                        <h2 className="font-semibold text-gray-800 mb-4">Announcements</h2>
                        <div className="space-y-3">
                            {announcements.map(a => (
                                <div key={a.id} className="p-3 bg-gray-50 rounded-lg">
                                    <div className="flex items-center gap-2 mb-1">
                                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${a.priority === 'urgent' ? 'bg-red-100 text-red-700' : a.priority === 'high' ? 'bg-orange-100 text-orange-700' : 'bg-blue-100 text-blue-700'}`}>{a.priority}</span>
                                        <span className="text-xs text-gray-400">{a.publish_date}</span>
                                    </div>
                                    <p className="text-sm font-medium">{a.title}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    const { today_attendance, this_month, leave_balance, recent_payslip, announcements, monthly_hours } = data;
    const monthLabels = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const hoursData = {
        labels: monthly_hours?.map(h => monthLabels[h.month - 1]) || [],
        datasets: [{ label: 'Work Hours', data: monthly_hours?.map(h => h.hours) || [], backgroundColor: '#6366F1', borderRadius: 6 }]
    };

    return (
        <div className="space-y-6">
            <div>
                <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
                <p className="text-gray-500 text-sm">Good {new Date().getHours() < 12 ? 'morning' : 'afternoon'}, {user?.name}</p>
            </div>
            <AttendanceWidget attendance={today_attendance} />
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard title="Days Worked" value={this_month?.days_worked || 0} sub="This month" icon="📅" color="text-indigo-600" />
                <StatCard title="Total Hours" value={`${Math.round(this_month?.total_hours || 0)}h`} sub="This month" icon="⏱️" color="text-blue-600" />
                <StatCard title="Overtime" value={`${Math.round(this_month?.overtime || 0)}h`} sub="This month" icon="⚡" color="text-yellow-600" />
                <StatCard title="Net Salary" value={recent_payslip ? `$${Number(recent_payslip.net_salary).toLocaleString()}` : 'N/A'} sub="Last paid" icon="💰" color="text-green-600" />
            </div>
            <div className="grid lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-800 mb-4">Monthly Work Hours</h2>
                    <Bar data={hoursData} options={{ responsive: true, plugins: { legend: { display: false } } }} />
                </div>
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-800 mb-4">Leave Balance</h2>
                    <div className="space-y-3">
                        {leave_balance?.map(lb => (
                            <div key={lb.id}>
                                <div className="flex justify-between text-sm mb-1">
                                    <span className="text-gray-600">{lb.leave_type?.name}</span>
                                    <span className="font-medium">{lb.remaining_days}/{lb.total_days}</span>
                                </div>
                                <div className="w-full bg-gray-100 rounded-full h-2">
                                    <div className="h-2 rounded-full" style={{ width: `${(lb.remaining_days / lb.total_days) * 100}%`, backgroundColor: lb.leave_type?.color || '#6366F1' }}></div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            {announcements?.length > 0 && (
                <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                    <h2 className="font-semibold text-gray-800 mb-4">Announcements</h2>
                    <div className="grid md:grid-cols-2 gap-3">
                        {announcements.map(a => (
                            <div key={a.id} className="p-3 bg-gray-50 rounded-lg">
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium mr-2 ${a.priority === 'urgent' ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'}`}>{a.priority}</span>
                                <span className="text-sm font-medium">{a.title}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
