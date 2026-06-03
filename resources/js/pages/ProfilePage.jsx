import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import api from '../api/axios';
import useAuthStore from '../store/authStore';

export default function ProfilePage() {
    const { user, refreshUser } = useAuthStore();
    const [changingPassword, setChangingPassword] = useState(false);
    const { register, handleSubmit, reset, watch, formState: { errors } } = useForm();

    const onPasswordSubmit = async (data) => {
        try {
            await api.post('/change-password', data);
            toast.success('Password changed successfully');
            setChangingPassword(false);
            reset();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        }
    };

    const profile = user?.profile;

    return (
        <div className="space-y-6 max-w-2xl">
            <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center gap-6 mb-6">
                    <div className="w-20 h-20 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold text-3xl">
                        {user?.name?.[0]?.toUpperCase()}
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-gray-800">{user?.name}</h2>
                        <p className="text-gray-500">{profile?.designation?.name}</p>
                        <p className="text-sm text-indigo-600">{profile?.employee_id}</p>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-4 text-sm">
                    {[
                        { label: 'Email', value: user?.email },
                        { label: 'Phone', value: profile?.phone || 'Not set' },
                        { label: 'Department', value: profile?.department?.name || 'N/A' },
                        { label: 'Employment Type', value: profile?.employment_type?.replace('_', ' ') || 'N/A' },
                        { label: 'Hire Date', value: profile?.hire_date || 'N/A' },
                        { label: 'Status', value: profile?.status || 'N/A' },
                        { label: 'Gender', value: profile?.gender || 'N/A' },
                        { label: 'Date of Birth', value: profile?.date_of_birth || 'N/A' },
                        { label: 'Emergency Contact', value: profile?.emergency_contact || 'N/A' },
                        { label: 'Address', value: profile?.address || 'N/A' },
                    ].map(f => (
                        <div key={f.label} className="p-3 bg-gray-50 rounded-lg">
                            <p className="text-gray-500 text-xs mb-0.5">{f.label}</p>
                            <p className="font-medium text-gray-800 capitalize">{f.value}</p>
                        </div>
                    ))}
                </div>
            </div>

            <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-semibold">Security</h3>
                    <button onClick={() => setChangingPassword(!changingPassword)} className="text-sm text-indigo-600 hover:underline">
                        {changingPassword ? 'Cancel' : 'Change Password'}
                    </button>
                </div>
                {changingPassword && (
                    <form onSubmit={handleSubmit(onPasswordSubmit)} className="space-y-3">
                        <input type="password" {...register('current_password', { required: true })} placeholder="Current Password" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                        <input type="password" {...register('password', { required: true, minLength: 8 })} placeholder="New Password (min 8 chars)" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                        <input type="password" {...register('password_confirmation', { required: true, validate: v => v === watch('password') || 'Passwords do not match' })} placeholder="Confirm New Password" className="w-full border rounded-lg px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                        {errors.password_confirmation && <p className="text-red-500 text-xs">{errors.password_confirmation.message}</p>}
                        <button type="submit" className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700">Update Password</button>
                    </form>
                )}
            </div>
        </div>
    );
}
