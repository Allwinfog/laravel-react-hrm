import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { MagnifyingGlassIcon, PlusIcon, PencilIcon, TrashIcon } from '@heroicons/react/24/outline';

const statusColors = { active: 'bg-green-100 text-green-700', inactive: 'bg-gray-100 text-gray-700', on_leave: 'bg-blue-100 text-blue-700', terminated: 'bg-red-100 text-red-700' };

export default function EmployeesPage() {
    const [employees, setEmployees] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [designations, setDesignations] = useState([]);
    const [search, setSearch] = useState('');
    const [deptFilter, setDeptFilter] = useState('');
    const [showForm, setShowForm] = useState(false);
    const [editing, setEditing] = useState(null);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [meta, setMeta] = useState(null);
    const { register, handleSubmit, reset, setValue, watch, formState: { errors } } = useForm();
    const selectedDept = watch('department_id');

    useEffect(() => { loadEmployees(); }, [search, deptFilter, page]);
    useEffect(() => { loadMasterData(); }, []);
    useEffect(() => {
        if (selectedDept) loadDesignations(selectedDept);
    }, [selectedDept]);

    const loadEmployees = async () => {
        setLoading(true);
        try {
            const res = await api.get('/employees', { params: { search, department_id: deptFilter, page } });
            setEmployees(res.data.data || []);
            setMeta(res.data.meta || res.data);
        } finally {
            setLoading(false);
        }
    };

    const loadMasterData = async () => {
        const [deptRes] = await Promise.all([api.get('/departments')]);
        setDepartments(deptRes.data || []);
    };

    const loadDesignations = async (deptId) => {
        const res = await api.get('/designations', { params: { department_id: deptId } });
        setDesignations(res.data || []);
    };

    const onSubmit = async (data) => {
        try {
            const formData = new FormData();
            Object.entries(data).forEach(([k, v]) => { if (v !== undefined && v !== '') formData.append(k, v); });
            if (editing) {
                await api.put(`/employees/${editing.id}`, data);
                toast.success('Employee updated');
            } else {
                await api.post('/employees', data);
                toast.success('Employee added');
            }
            setShowForm(false); setEditing(null); reset(); loadEmployees();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        }
    };

    const handleEdit = (emp) => {
        setEditing(emp);
        setValue('name', emp.name);
        setValue('email', emp.email);
        setValue('department_id', emp.profile?.department_id);
        setValue('designation_id', emp.profile?.designation_id);
        setValue('hire_date', emp.profile?.hire_date);
        setValue('employment_type', emp.profile?.employment_type);
        setValue('phone', emp.profile?.phone);
        setValue('gender', emp.profile?.gender);
        setValue('date_of_birth', emp.profile?.date_of_birth);
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this employee?')) return;
        try {
            await api.delete(`/employees/${id}`);
            toast.success('Employee deleted');
            loadEmployees();
        } catch { toast.error('Failed'); }
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
                <button onClick={() => { setEditing(null); reset(); setShowForm(true); }} className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2">
                    <PlusIcon className="w-4 h-4" /> Add Employee
                </button>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="p-4 border-b flex gap-3 flex-wrap">
                    <div className="relative flex-1 min-w-48">
                        <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search employees..." className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                    </div>
                    <select value={deptFilter} onChange={e => setDeptFilter(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                        <option value="">All Departments</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                    </select>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Employee</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">ID</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Department</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Designation</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Type</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Hire Date</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Status</th>
                                <th className="text-left px-4 py-3 text-gray-500 font-medium">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {employees.map(emp => (
                                <tr key={emp.id} className="hover:bg-gray-50">
                                    <td className="px-4 py-3">
                                        <div className="flex items-center gap-3">
                                            <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium text-sm flex-shrink-0">
                                                {emp.name[0].toUpperCase()}
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-800">{emp.name}</p>
                                                <p className="text-xs text-gray-500">{emp.email}</p>
                                            </div>
                                        </div>
                                    </td>
                                    <td className="px-4 py-3 text-gray-600 font-mono text-xs">{emp.profile?.employee_id}</td>
                                    <td className="px-4 py-3 text-gray-600">{emp.profile?.department?.name || '-'}</td>
                                    <td className="px-4 py-3 text-gray-600">{emp.profile?.designation?.name || '-'}</td>
                                    <td className="px-4 py-3 capitalize text-gray-600">{emp.profile?.employment_type?.replace('_', ' ')}</td>
                                    <td className="px-4 py-3 text-gray-600">{emp.profile?.hire_date}</td>
                                    <td className="px-4 py-3"><span className={`px-2 py-0.5 rounded-full text-xs font-medium capitalize ${statusColors[emp.profile?.status] || 'bg-gray-100 text-gray-700'}`}>{emp.profile?.status}</span></td>
                                    <td className="px-4 py-3">
                                        <div className="flex gap-2">
                                            <button onClick={() => handleEdit(emp)} className="p-1 text-gray-500 hover:text-indigo-600 rounded"><PencilIcon className="w-4 h-4" /></button>
                                            <button onClick={() => handleDelete(emp.id)} className="p-1 text-gray-500 hover:text-red-600 rounded"><TrashIcon className="w-4 h-4" /></button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {employees.length === 0 && !loading && (
                                <tr><td colSpan={8} className="px-4 py-8 text-center text-gray-500">No employees found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4 overflow-y-auto">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-2xl my-8">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-semibold text-lg">{editing ? 'Edit Employee' : 'Add Employee'}</h3>
                            <button onClick={() => { setShowForm(false); setEditing(null); reset(); }} className="text-gray-500 hover:text-gray-700 text-xl">✕</button>
                        </div>
                        <form onSubmit={handleSubmit(onSubmit)} className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Full Name *</label>
                                <input {...register('name', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Email *</label>
                                <input type="email" {...register('email', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            {!editing && (
                                <div>
                                    <label className="block text-sm font-medium text-gray-700 mb-1">Password</label>
                                    <input type="password" {...register('password')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" placeholder="Auto-generated if empty" />
                                </div>
                            )}
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
                                <input {...register('phone')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Department *</label>
                                <select {...register('department_id', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="">Select</option>
                                    {departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Designation *</label>
                                <select {...register('designation_id', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="">Select</option>
                                    {designations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Hire Date *</label>
                                <input type="date" {...register('hire_date', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Employment Type *</label>
                                <select {...register('employment_type', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="full_time">Full Time</option>
                                    <option value="part_time">Part Time</option>
                                    <option value="contract">Contract</option>
                                    <option value="intern">Intern</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                                <select {...register('gender')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="">Select</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="other">Other</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Date of Birth</label>
                                <input type="date" {...register('date_of_birth')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Role</label>
                                <select {...register('role')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="employee">Employee</option>
                                    <option value="manager">Manager</option>
                                    <option value="hr">HR</option>
                                    <option value="admin">Admin</option>
                                </select>
                            </div>
                            <div className="col-span-2 flex gap-3 pt-2">
                                <button type="button" onClick={() => { setShowForm(false); setEditing(null); reset(); }} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">{editing ? 'Update' : 'Add Employee'}</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
