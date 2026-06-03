import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import { TrashIcon } from '@heroicons/react/24/outline';

export default function HolidaysPage() {
    const [holidays, setHolidays] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [year, setYear] = useState(new Date().getFullYear());
    const { register, handleSubmit, reset } = useForm();

    useEffect(() => { loadHolidays(); }, [year]);

    const loadHolidays = async () => {
        const res = await api.get('/holidays', { params: { year } });
        setHolidays(res.data || []);
    };

    const onSubmit = async (data) => {
        try {
            await api.post('/holidays', data);
            toast.success('Holiday added');
            setShowForm(false); reset(); loadHolidays();
        } catch { toast.error('Failed'); }
    };

    const handleDelete = async (id) => {
        if (!confirm('Delete this holiday?')) return;
        await api.delete(`/holidays/${id}`);
        toast.success('Holiday deleted');
        loadHolidays();
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Holidays</h1>
                <button onClick={() => setShowForm(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium">+ Add Holiday</button>
            </div>
            <select value={year} onChange={e => setYear(e.target.value)} className="border rounded-lg px-3 py-2 text-sm outline-none">
                {[2024, 2025, 2026].map(y => <option key={y}>{y}</option>)}
            </select>
            <div className="bg-white rounded-xl shadow-sm border border-gray-100">
                <div className="divide-y">
                    {holidays.map(h => (
                        <div key={h.id} className="flex items-center justify-between px-6 py-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex flex-col items-center justify-center">
                                    <span className="text-xs text-indigo-600 font-medium">{new Date(h.date).toLocaleDateString('en', { month: 'short' })}</span>
                                    <span className="text-lg font-bold text-indigo-700">{new Date(h.date).getDate()}</span>
                                </div>
                                <div>
                                    <p className="font-medium">{h.name}</p>
                                    <p className="text-xs text-gray-500 capitalize">{h.type} • {new Date(h.date).toLocaleDateString('en', { weekday: 'long' })}</p>
                                </div>
                            </div>
                            <button onClick={() => handleDelete(h.id)} className="p-1.5 text-gray-400 hover:text-red-500 rounded"><TrashIcon className="w-4 h-4" /></button>
                        </div>
                    ))}
                    {holidays.length === 0 && <p className="text-center py-8 text-gray-500">No holidays configured for {year}</p>}
                </div>
            </div>
            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-sm">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-semibold">Add Holiday</h3>
                            <button onClick={() => setShowForm(false)} className="text-gray-500">✕</button>
                        </div>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3">
                            <input {...register('name', { required: true })} placeholder="Holiday Name" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <input type="date" {...register('date', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            <select {...register('type')} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                <option value="public">Public</option>
                                <option value="national">National</option>
                                <option value="optional">Optional</option>
                            </select>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => setShowForm(false)} className="flex-1 border text-gray-700 py-2 rounded-lg text-sm">Cancel</button>
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm">Add</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
