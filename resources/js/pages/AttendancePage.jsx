import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import AttendanceWidget from '../components/attendance/AttendanceWidget';
import { format } from 'date-fns';

const statusColors = { present: 'bg-green-100 text-green-700', late: 'bg-yellow-100 text-yellow-700', absent: 'bg-red-100 text-red-700', on_leave: 'bg-blue-100 text-blue-700', half_day: 'bg-purple-100 text-purple-700', holiday: 'bg-gray-100 text-gray-700' };

export default function AttendancePage() {
    const { isHR, user } = useAuthStore();
    const [tab, setTab] = useState('my');
    const [todayAttendance, setTodayAttendance] = useState(null);
    const [records, setRecords] = useState([]);
    const [summary, setSummary] = useState(null);
    const [allRecords, setAllRecords] = useState([]);
    const [loading, setLoading] = useState(true);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());

    useEffect(() => {
        loadData();
    }, [month, year, tab]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [todayRes, summaryRes] = await Promise.all([
                api.get('/attendance/today'),
                api.get('/attendance/summary', { params: { month, year } }),
            ]);
            setTodayAttendance(todayRes.data.attendance);
            setSummary(summaryRes.data.summary);

            if (tab === 'my') {
                const res = await api.get('/attendance/my', { params: { month, year } });
                setRecords(res.data.data?.data || []);
            } else if (isHR() && tab === 'all') {
                const res = await api.get('/attendance', { params: { month, year } });
                setAllRecords(res.data.data?.data || []);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
            <AttendanceWidget attendance={todayAttendance} />

            {summary && (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    {[
                        { label: 'Present', value: summary.present_days, color: 'text-green-600' },
                        { label: 'Late', value: summary.late_days, color: 'text-yellow-600' },
                        { label: 'Absent', value: summary.absent_days, color: 'text-red-600' },
                        { label: 'Half Days', value: summary.half_days, color: 'text-purple-600' },
                        { label: 'Total Hours', value: `${Math.round(summary.total_work_hours || 0)}h`, color: 'text-blue-600' },
                        { label: 'Overtime', value: `${Math.round(summary.total_overtime || 0)}h`, color: 'text-indigo-600' },
                    ].map(s => (
                        <div key={s.label} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 text-center">
                            <p className={`text-xl font-bold ${s.color}`}>{s.value}</p>
                            <p className="text-xs text-gray-500 mt-1">{s.label}</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b flex items-center justify-between flex-wrap gap-3">
                    <div className="flex gap-2">
                        <button onClick={() => setTab('my')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'my' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>My Attendance</button>
                        {isHR() && <button onClick={() => setTab('all')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'all' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>All Employees</button>}
                    </div>
                    <div className="flex gap-2">
                        <select value={month} onChange={e => setMonth(e.target.value)} className="text-sm border rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-indigo-500">
                            {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => (
                                <option key={i} value={i + 1}>{m}</option>
                            ))}
                        </select>
                        <select value={year} onChange={e => setYear(e.target.value)} className="text-sm border rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-indigo-500">
                            {[2023, 2024, 2025, 2026].map(y => <option key={y} value={y}>{y}</option>)}
                        </select>
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {tab === 'all' && <th className="text-left px-4 py-3 text-gray-500 font-medium">Employee</th>}
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Date</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Check In</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Check Out</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Work Hours</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Break</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Overtime</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {(tab === 'my' ? records : allRecords).map(r => (
                                <tr key={r.id} className="hover:bg-gray-50">
                                    {tab === 'all' && <td className="px-4 py-3 font-medium">{r.user?.name}</td>}
                                    <td className="px-4 py-3 text-gray-700">{r.date}</td>
                                    <td className="px-4 py-3">{r.check_in ? format(new Date(r.check_in), 'HH:mm') : '-'}</td>
                                    <td className="px-4 py-3">{r.check_out ? format(new Date(r.check_out), 'HH:mm') : '-'}</td>
                                    <td className="px-4 py-3 font-medium text-indigo-600">{r.work_hours || 0}h</td>
                                    <td className="px-4 py-3 text-orange-600">{r.break_hours || 0}h</td>
                                    <td className="px-4 py-3 text-green-600">{r.overtime_hours || 0}h</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[r.status] || 'bg-gray-100 text-gray-700'}`}>{r.status?.replace('_', ' ')}</span></td>
                                </tr>
                            ))}
                            {(tab === 'my' ? records : allRecords).length === 0 && !loading && (
                                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No records found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
