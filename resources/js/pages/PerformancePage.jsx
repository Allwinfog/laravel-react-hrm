import React, { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

const StarRating = ({ value, onChange }) => (
    <div className="flex gap-1">
        {[1,2,3,4,5].map(star => (
            <button key={star} type="button" onClick={() => onChange(star)} className={`text-2xl ${star <= value ? 'text-yellow-400' : 'text-gray-300'} hover:text-yellow-400 transition-colors`}>★</button>
        ))}
    </div>
);

export default function PerformancePage() {
    const { isHR, user } = useAuthStore();
    const [reviews, setReviews] = useState([]);
    const [employees, setEmployees] = useState([]);
    const [showForm, setShowForm] = useState(false);
    const [rating, setRating] = useState(0);
    const { register, handleSubmit, reset, setValue } = useForm();

    useEffect(() => {
        api.get('/performance').then(r => setReviews(r.data.data || []));
        if (isHR()) api.get('/employees').then(r => setEmployees(r.data.data || []));
    }, []);

    const onSubmit = async (data) => {
        try {
            await api.post('/performance', { ...data, overall_rating: rating });
            toast.success('Review submitted');
            setShowForm(false); reset(); setRating(0);
            api.get('/performance').then(r => setReviews(r.data.data || []));
        } catch { toast.error('Failed'); }
    };

    const getRatingColor = (r) => {
        if (r >= 4.5) return 'text-green-600';
        if (r >= 3.5) return 'text-blue-600';
        if (r >= 2.5) return 'text-yellow-600';
        return 'text-red-600';
    };

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Performance Reviews</h1>
                {isHR() && <button onClick={() => setShowForm(true)} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium">+ Add Review</button>}
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {reviews.map(r => (
                    <div key={r.id} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100">
                        <div className="flex items-center justify-between mb-3">
                            <div className="flex items-center gap-2">
                                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium text-sm">{r.user?.name?.[0]}</div>
                                <div>
                                    <p className="font-medium text-sm">{r.user?.name}</p>
                                    <p className="text-xs text-gray-500">{r.period}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <p className={`text-xl font-bold ${getRatingColor(r.overall_rating)}`}>{r.overall_rating}</p>
                                <p className="text-xs text-gray-500">/ 5.0</p>
                            </div>
                        </div>
                        <div className="flex gap-1 mb-3">
                            {[1,2,3,4,5].map(s => (
                                <span key={s} className={`text-lg ${s <= r.overall_rating ? 'text-yellow-400' : 'text-gray-200'}`}>★</span>
                            ))}
                        </div>
                        {r.strengths && <p className="text-xs text-gray-600 mb-2"><span className="font-medium text-green-700">Strengths:</span> {r.strengths}</p>}
                        {r.improvements && <p className="text-xs text-gray-600"><span className="font-medium text-orange-600">Improvements:</span> {r.improvements}</p>}
                        <div className="mt-3 flex justify-between items-center">
                            <span className="text-xs text-gray-400">Reviewed by {r.reviewer?.name}</span>
                            <span className={`text-xs px-2 py-0.5 rounded-full ${r.status === 'acknowledged' ? 'bg-green-100 text-green-700' : r.status === 'submitted' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700'}`}>{r.status}</span>
                        </div>
                    </div>
                ))}
                {reviews.length === 0 && <div className="col-span-3 text-center py-12 text-gray-500">No performance reviews yet</div>}
            </div>

            {showForm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-lg">
                        <div className="flex justify-between items-center mb-6">
                            <h3 className="font-semibold text-lg">New Performance Review</h3>
                            <button onClick={() => setShowForm(false)} className="text-gray-500 text-xl">✕</button>
                        </div>
                        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
                                <select {...register('user_id', { required: true })} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500">
                                    <option value="">Select Employee</option>
                                    {employees.map(e => <option key={e.id} value={e.id}>{e.name}</option>)}
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Review Period</label>
                                <input {...register('period', { required: true })} placeholder="e.g. Q1 2026" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-2">Overall Rating</label>
                                <StarRating value={rating} onChange={setRating} />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Strengths</label>
                                <textarea {...register('strengths')} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" placeholder="Key strengths..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Areas for Improvement</label>
                                <textarea {...register('improvements')} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" placeholder="Areas to improve..." />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Goals</label>
                                <textarea {...register('goals')} rows={2} className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" placeholder="Goals for next period..." />
                            </div>
                            <div className="flex gap-3">
                                <button type="button" onClick={() => { setShowForm(false); reset(); }} className="flex-1 border text-gray-700 py-2 rounded-lg text-sm">Cancel</button>
                                <button type="submit" className="flex-1 bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium">Submit Review</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
