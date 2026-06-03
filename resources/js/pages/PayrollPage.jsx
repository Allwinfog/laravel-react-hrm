import React, { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../api/axios';

const statusColors = { draft: 'bg-yellow-100 text-yellow-700', approved: 'bg-blue-100 text-blue-700', paid: 'bg-green-100 text-green-700' };

export default function PayrollPage() {
    const [payrolls, setPayrolls] = useState([]);
    const [loading, setLoading] = useState(true);
    const [month, setMonth] = useState(new Date().getMonth() + 1);
    const [year, setYear] = useState(new Date().getFullYear());
    const [generating, setGenerating] = useState(false);
    const [selected, setSelected] = useState(null);

    useEffect(() => { loadPayrolls(); }, [month, year]);

    const loadPayrolls = async () => {
        setLoading(true);
        try {
            const res = await api.get('/payroll', { params: { month, year } });
            setPayrolls(res.data.data || []);
        } finally {
            setLoading(false);
        }
    };

    const generatePayroll = async () => {
        setGenerating(true);
        try {
            const res = await api.post('/payroll/generate', { month, year });
            toast.success(res.data.message);
            loadPayrolls();
        } catch (err) {
            toast.error('Failed to generate payroll');
        } finally {
            setGenerating(false);
        }
    };

    const approvePayroll = async (id) => {
        try {
            await api.post(`/payroll/${id}/approve`);
            toast.success('Payroll approved');
            loadPayrolls();
        } catch { toast.error('Failed'); }
    };

    const markPaid = async (id) => {
        const date = prompt('Enter payment date (YYYY-MM-DD):') || new Date().toISOString().split('T')[0];
        try {
            await api.post(`/payroll/${id}/mark-paid`, { payment_date: date });
            toast.success('Marked as paid');
            loadPayrolls();
        } catch { toast.error('Failed'); }
    };

    const totalNet = payrolls.reduce((s, p) => s + parseFloat(p.net_salary || 0), 0);
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
                <button onClick={generatePayroll} disabled={generating} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                    {generating ? 'Generating...' : '⚡ Generate Payroll'}
                </button>
            </div>

            <div className="flex gap-3">
                <select value={month} onChange={e => setMonth(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                    {monthNames.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
                <select value={year} onChange={e => setYear(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                    {[2023, 2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
                </select>
            </div>

            {payrolls.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <p className="text-xs text-gray-500">Total Employees</p>
                        <p className="text-xl font-bold text-gray-800">{payrolls.length}</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <p className="text-xs text-gray-500">Total Net Payable</p>
                        <p className="text-xl font-bold text-indigo-600">${totalNet.toLocaleString()}</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <p className="text-xs text-gray-500">Approved</p>
                        <p className="text-xl font-bold text-blue-600">{payrolls.filter(p => p.status !== 'draft').length}</p>
                    </div>
                    <div className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                        <p className="text-xs text-gray-500">Paid</p>
                        <p className="text-xl font-bold text-green-600">{payrolls.filter(p => p.status === 'paid').length}</p>
                    </div>
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b">
                    <h2 className="font-semibold text-gray-800">Payroll — {monthNames[month - 1]} {year}</h2>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Employee</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Basic</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Earnings</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Deductions</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Net</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Days</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {payrolls.map(p => (
                                <tr key={p.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3">
                                        <div>
                                            <p className="font-medium">{p.user?.name}</p>
                                            <p className="text-xs text-gray-500">{p.user?.profile?.department?.name}</p>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3">${Number(p.basic_salary).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-green-600">${Number(p.total_earnings).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-red-600">${Number(p.total_deductions).toLocaleString()}</td>
                                    <td className="px-4 py-3 font-bold text-indigo-600">${Number(p.net_salary).toLocaleString()}</td>
                                    <td className="px-4 py-3 text-xs text-gray-500">{p.present_days}/{p.working_days}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[p.status]}`}>{p.status}</span></td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-2">
                                            <button onClick={() => setSelected(p)} className="text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-2 py-1 rounded">View</button>
                                            {p.status === 'draft' && <button onClick={() => approvePayroll(p.id)} className="text-xs bg-blue-100 text-blue-700 hover:bg-blue-200 px-2 py-1 rounded">Approve</button>}
                                            {p.status === 'approved' && <button onClick={() => markPaid(p.id)} className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded">Mark Paid</button>}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {payrolls.length === 0 && !loading && (
                                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No payroll generated. Click "Generate Payroll" to create.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Payroll Detail Modal */}
            {selected && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-semibold text-lg">Salary Slip — {monthNames[selected.month - 1]} {selected.year}</h3>
                            <button onClick={() => setSelected(null)} className="text-gray-500 hover:text-gray-700 text-xl">✕</button>
                        </div>
                        <div className="space-y-4">
                            <div className="flex items-center gap-4 p-4 bg-indigo-50 rounded-xl">
                                <div className="w-12 h-12 rounded-full bg-indigo-200 flex items-center justify-center text-indigo-700 font-bold text-lg">{selected.user?.name?.[0]}</div>
                                <div>
                                    <p className="font-semibold">{selected.user?.name}</p>
                                    <p className="text-sm text-gray-500">{selected.user?.profile?.department?.name}</p>
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-3 text-sm">
                                <div className="p-3 bg-green-50 rounded-lg">
                                    <p className="text-gray-500 text-xs mb-1">Basic Salary</p>
                                    <p className="font-semibold text-green-700">${Number(selected.basic_salary).toLocaleString()}</p>
                                </div>
                                <div className="p-3 bg-blue-50 rounded-lg">
                                    <p className="text-gray-500 text-xs mb-1">Total Earnings</p>
                                    <p className="font-semibold text-blue-700">${Number(selected.total_earnings).toLocaleString()}</p>
                                </div>
                                <div className="p-3 bg-red-50 rounded-lg">
                                    <p className="text-gray-500 text-xs mb-1">Total Deductions</p>
                                    <p className="font-semibold text-red-700">${Number(selected.total_deductions).toLocaleString()}</p>
                                </div>
                                <div className="p-3 bg-indigo-50 rounded-lg">
                                    <p className="text-gray-500 text-xs mb-1">Net Salary</p>
                                    <p className="font-bold text-indigo-700 text-lg">${Number(selected.net_salary).toLocaleString()}</p>
                                </div>
                            </div>
                            <div className="p-3 bg-gray-50 rounded-lg grid grid-cols-3 gap-3 text-sm text-center">
                                <div><p className="text-xs text-gray-500">Present</p><p className="font-medium">{selected.present_days}</p></div>
                                <div><p className="text-xs text-gray-500">Working Days</p><p className="font-medium">{selected.working_days}</p></div>
                                <div><p className="text-xs text-gray-500">Total Hours</p><p className="font-medium">{Math.round(selected.total_hours)}h</p></div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
