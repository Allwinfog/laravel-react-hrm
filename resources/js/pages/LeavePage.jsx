import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

const statusColors = { pending: 'bg-yellow-100 text-yellow-700', approved: 'bg-green-100 text-green-700', rejected: 'bg-red-100 text-red-700', cancelled: 'bg-gray-100 text-gray-700' };

export default function LeavePage() {
    const { isHR } = useAuthStore();
    const [tab, setTab] = useState('my');
    const [leaves, setLeaves] = useState([]);
    const [balances, setBalances] = useState([]);
    const [leaveTypes, setLeaveTypes] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [showReject, setShowReject] = useState(null);
    const [loading, setLoading] = useState(false);
    const { register, handleSubmit, reset, formState: { errors } } = useForm();
    const { register: regReject, handleSubmit: handleRejectSubmit, reset: resetReject } = useForm();

    useEffect(() => { loadData(); }, [tab]);

    const loadData = async () => {
        setLoading(true);
        try {
            const [leavesRes, balancesRes, typesRes] = await Promise.all([
                api.get('/leave/requests', { params: tab === 'pending' ? { status: 'pending' } : {} }),
                api.get('/leave/balances'),
                api.get('/leave/types'),
            ]);
            setLeaves(leavesRes.data.data || []);
            setBalances(balancesRes.data || []);
            setLeaveTypes(typesRes.data || []);
        } finally {
            setLoading(false);
        }
    };

    const onSubmit = async (data) => {
        setLoading(true);
        try {
            await api.post('/leave/requests', data);
            toast.success('Leave request submitted!');
            setShowForm(false);
            reset();
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed to submit');
        } finally {
            setLoading(false);
        }
    };

    const handleApprove = async (id) => {
        try {
            await api.post(`/leave/requests/${id}/approve`);
            toast.success('Leave approved');
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        }
    };

    const handleReject = async (data) => {
        try {
            await api.post(`/leave/requests/${showReject}/reject`, data);
            toast.success('Leave rejected');
            setShowReject(null);
            resetReject();
            loadData();
        } catch (err) {
            toast.error('Failed');
        }
    };

    const handleCancel = async (id) => {
        if (!confirm('Cancel this leave request?')) return;
        try {
            await api.post(`/leave/requests/${id}/cancel`);
            toast.success('Leave cancelled');
            loadData();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Leave Management</h1>
                <button onClick={() => setShowForm(true)} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">+ Apply Leave</button>
            </div>

            {/* Leave Balances */}
            {balances.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                    {balances.map(b => (
                        <div key={b.id} className="bg-white rounded-xl p-4 shadow-sm border border-gray-100">
                            <div className="w-3 h-3 rounded-full mb-2" style={{ backgroundColor: b.leave_type?.color }}></div>
                            <p className="text-xs text-gray-500 mb-1">{b.leave_type?.name}</p>
                            <p className="text-xl font-bold text-gray-800">{b.remaining_days}<span className="text-xs text-gray-400">/{b.total_days}</span></p>
                            <p className="text-xs text-gray-400">remaining</p>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b flex gap-2">
                    <button onClick={() => setTab('my')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'my' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>My Leaves</button>
                    {isHR() && <button onClick={() => setTab('pending')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'pending' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>Pending Approvals</button>}
                    {isHR() && <button onClick={() => setTab('all')} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${tab === 'all' ? 'bg-indigo-600 text-white' : 'text-gray-600 hover:bg-gray-100'}`}>All Requests</button>}
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {isHR() && <th className="text-left px-4 py-3 text-gray-500 font-medium">Employee</th>}
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Type</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">From</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">To</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Days</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Reason</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {leaves.map(l => (
                                <tr key={l.id} className="hover:bg-gray-50">
                                    {isHR() && <td className="px-4 py-3 font-medium">{l.user?.name}</td>}
                                    <td className="px-4 py-3">
                                        <span className="inline-flex items-center gap-1.5">
                                            <span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: l.leave_type?.color }}></span>
                                            {l.leave_type?.name}
                                        </span>
                                    </td>
                                    <td className="px-4 py-3">{l.start_date}</td>
                                    <td className="px-4 py-3">{l.end_date}</td>
                                    <td className="px-4 py-3 font-medium">{l.days}</td>
                                    <td className="px-4 py-3 max-w-xs truncate text-gray-500">{l.reason}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusColors[l.status]}`}>{l.status}</span></td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-2">
                                            {isHR() && l.status === 'pending' && (
                                                <>
                                                    <button onClick={() => handleApprove(l.id)} className="text-xs bg-green-100 text-green-700 hover:bg-green-200 px-2 py-1 rounded">Approve</button>
                                                    <button onClick={() => setShowReject(l.id)} className="text-xs bg-red-100 text-red-700 hover:bg-red-200 px-2 py-1 rounded">Reject</button>
                                                </>
                                            )}
                                            {l.status === 'pending' && (
                                                <button onClick={() => handleCancel(l.id)} className="text-xs bg-gray-100 text-gray-700 hover:bg-gray-200 px-2 py-1 rounded">Cancel</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {leaves.length === 0 && !loading && (
                                <tr><td colSpan={9} className="px-4 py-8 text-center text-gray-500">No leave requests</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Apply Leave Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-semibold text-lg">Apply Leave</h3>
                            <button onClick={() => { setShowForm(false); reset(); }} className="text-gray-500 hover:text-gray-700 text-xl">✕</button>
                        </div>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Leave Type</label>
                                <select {...register('leave_type_id', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="">Select type</option>
                                    {leaveTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
                                </select>
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
                                    <input type="date" {...register('start_date', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
                                    <input type="date" {...register('end_date', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                                </div>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                                <textarea {...register('reason', { required: true, minLength: 10 })} rows={3} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" placeholder="Provide reason (min 10 characters)"></textarea>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => { setShowForm(false); reset(); }} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                                <button type="submit" disabled={loading} className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-60">Submit</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Reject Modal */}
            {showReject && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
                        <h3 className="font-semibold text-lg mb-4">Reject Leave</h3>
                        <form onSubmit={handleRejectSubmit(handleReject)} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Reason for Rejection</label>
                                <textarea {...regReject('rejection_reason', { required: true })} rows={3} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500"></textarea>
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setShowReject(null)} className="flex-1 border text-gray-700 py-2 rounded-lg text-sm">Cancel</button>
                                <button type="submit" className="flex-1 bg-red-600 text-white py-2 rounded-lg text-sm font-medium">Reject</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
