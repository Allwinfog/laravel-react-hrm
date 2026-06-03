import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';

export default function DepartmentsPage() {
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [showDeptForm, setShowDeptForm] = useState(false);
    const [showDesigForm, setShowDesigForm] = useState(false);
    const { register: regDept, handleSubmit: submitDept, reset: resetDept } = useForm();
    const { register: regDesig, handleSubmit: submitDesig, reset: resetDesig } = useForm();

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        const [deptRes, desigRes] = await Promise.all([api.get('/departments'), api.get('/designations')]);
        setDepartments(deptRes.data || []);
        setDesignations(desigRes.data || []);
    };

    const onDeptSubmit = async (data) => {
        try {
            await api.post('/departments', data);
            toast.success('Department added');
            setShowDeptForm(false); resetDept(); loadData();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    const onDesigSubmit = async (data) => {
        try {
            await api.post('/designations', data);
            toast.success('Designation added');
            setShowDesigForm(false); resetDesig(); loadData();
        } catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
    };

    return (
        <div className="space-y-6">
            <h1 className="text-2xl font-bold text-gray-900">Departments & Designations</h1>

            <div className="grid lg:grid-cols-2 gap-6">
                {/* Departments */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="p-4 border-b flex justify-between items-center">
                        <h2 className="font-semibold">Departments</h2>
                        <button onClick={() => setShowDeptForm(true)} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">+ Add</button>
                    </div>
                    <div className="divide-y">
                        {departments.map(d => (
                            <div key={d.id} className="px-4 py-3 flex items-center justify-between">
                                <div>
                                    <p className="font-medium text-sm">{d.name}</p>
                                    <p className="text-xs text-gray-500">{d.code} • {d.designations?.length || 0} roles</p>
                                </div>
                                <div className="text-xs text-gray-500">{d.employee_count || 0} employees</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Designations */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                    <div className="p-4 border-b flex justify-between items-center">
                        <h2 className="font-semibold">Designations</h2>
                        <button onClick={() => setShowDesigForm(true)} className="bg-indigo-600 text-white px-3 py-1.5 rounded-lg text-xs font-medium">+ Add</button>
                    </div>
                    <div className="divide-y">
                        {designations.map(d => (
                            <div key={d.id} className="px-4 py-3">
                                <p className="font-medium text-sm">{d.name}</p>
                                <p className="text-xs text-gray-500">{d.department?.name} • ${Number(d.min_salary).toLocaleString()} - ${Number(d.max_salary).toLocaleString()}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {showDeptForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold">Add Department</h3>
                            <button onClick={() => setShowDeptForm(false)} className="text-gray-500">✕</button>
                        </div>
                        <form onSubmit={submitDept(onDeptSubmit)} className="space-y-3">
                            <input {...regDept('name', { required: true })} placeholder="Department Name" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <input {...regDept('code', { required: true })} placeholder="Code (e.g. ENG)" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <textarea {...regDept('description')} placeholder="Description" rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500"></textarea>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setShowDeptForm(false)} className="flex-1 border text-gray-700 py-2 rounded-lg text-sm">Cancel</button>
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm">Add</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {showDesigForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold">Add Designation</h3>
                            <button onClick={() => setShowDesigForm(false)} className="text-gray-500">✕</button>
                        </div>
                        <form onSubmit={submitDesig(onDesigSubmit)} className="space-y-3">
                            <input {...regDesig('name', { required: true })} placeholder="Designation Name" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <select {...regDesig('department_id', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                <option value="">Select Department</option>
                                {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                            </select>
                            <input type="number" {...regDesig('min_salary')} placeholder="Min Salary" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <input type="number" {...regDesig('max_salary')} placeholder="Max Salary" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setShowDesigForm(false)} className="flex-1 border text-gray-700 py-2 rounded-lg text-sm">Cancel</button>
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm">Add</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
