import React, { useState, useEffect } from 'react';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function SalarySlipPage() {
    const { user } = useAuthStore();
    const [slips, setSlips] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        api.get('/payroll/my-slips').then(r => { setSlips(r.data); setLoading(false); }).catch(() => setLoading(false));
    }, []);

    if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div></div>;

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">My Salary Slips</h1>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {slips.map(slip => (
                    <div key={slip.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:border-indigo-200 cursor-pointer transition-colors" onClick={() => setSelected(slip)}>
                        <div className="flex items-center justify-between mb-4">
                            <div>
                                <p className="font-semibold text-gray-800">{monthNames[slip.month - 1]} {slip.year}</p>
                                <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${slip.status === 'paid' ? 'bg-green-100 text-green-700' : slip.status === 'approved' ? 'bg-blue-100 text-blue-700' : 'bg-yellow-100 text-yellow-700'}`}>{slip.status}</span>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-gray-500">Net Salary</p>
                                <p className="text-xl font-bold text-indigo-600">${Number(slip.net_salary).toLocaleString()}</p>
                            </div>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="bg-gray-50 rounded-lg p-2">
                                <p className="text-gray-500">Earnings</p>
                                <p className="font-medium text-green-600">${Number(slip.total_earnings).toLocaleString()}</p>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-2">
                                <p className="text-gray-500">Deductions</p>
                                <p className="font-medium text-red-600">${Number(slip.total_deductions).toLocaleString()}</p>
                            </div>
                            <div className="bg-gray-50 rounded-lg p-2">
                                <p className="text-gray-500">Days</p>
                                <p className="font-medium">{slip.present_days}/{slip.working_days}</p>
                            </div>
                        </div>
                    </div>
                ))}
                {slips.length === 0 && <div className="col-span-3 text-center py-12 text-gray-500">No salary slips available yet</div>}
            </div>

            {selected && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-8 w-full max-w-md">
                        <div className="text-center mb-6">
                            <h2 className="text-xl font-bold">Salary Slip</h2>
                            <p className="text-gray-500">{monthNames[selected.month - 1]} {selected.year}</p>
                        </div>
                        <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl mb-6">
                            <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-lg">{user?.name?.[0]}</div>
                            <div>
                                <p className="font-semibold">{user?.name}</p>
                                <p className="text-sm text-gray-500">{user?.profile?.department?.name} — {user?.profile?.designation?.name}</p>
                            </div>
                        </div>
                        <div className="space-y-3 mb-6">
                            <h3 className="font-semibold text-green-700 text-sm">Earnings</h3>
                            {selected.components?.earnings && Object.entries(selected.components.earnings).map(([k, v]) => (
                                <div key={k} className="flex justify-between text-sm">
                                    <span className="text-gray-600 capitalize">{k.replace('_', ' ')}</span>
                                    <span className="font-medium">${Number(v).toLocaleString()}</span>
                                </div>
                            ))}
                            <div className="border-t pt-2 flex justify-between font-semibold text-green-700">
                                <span>Total Earnings</span>
                                <span>${Number(selected.total_earnings).toLocaleString()}</span>
                            </div>
                        </div>
                        <div className="space-y-3 mb-6">
                            <h3 className="font-semibold text-red-700 text-sm">Deductions</h3>
                            {selected.components?.deductions && Object.entries(selected.components.deductions).map(([k, v]) => (
                                <div key={k} className="flex justify-between text-sm">
                                    <span className="text-gray-600 capitalize">{k.replace('_', ' ')}</span>
                                    <span className="font-medium text-red-600">-${Number(v).toLocaleString()}</span>
                                </div>
                            ))}
                            <div className="border-t pt-2 flex justify-between font-semibold text-red-700">
                                <span>Total Deductions</span>
                                <span>-${Number(selected.total_deductions).toLocaleString()}</span>
                            </div>
                        </div>
                        <div className="p-4 bg-indigo-50 rounded-xl flex justify-between items-center mb-6">
                            <span className="font-bold text-gray-800">Net Salary</span>
                            <span className="text-2xl font-bold text-indigo-600">${Number(selected.net_salary).toLocaleString()}</span>
                        </div>
                        <button onClick={() => setSelected(null)} className="w-full border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Close</button>
                    </div>
                </div>
            )}
        </div>
    );
}
