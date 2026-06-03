import React, { useState, useRef, useCallback } from 'react';
import Webcam from 'react-webcam';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { CameraIcon, PlayIcon, StopIcon, PauseIcon } from '@heroicons/react/24/solid';
import { format, differenceInSeconds } from 'date-fns';

export default function AttendanceWidget({ attendance: initialAttendance }) {
    const [attendance, setAttendance] = useState(initialAttendance);
    const [showCamera, setShowCamera] = useState(false);
    const [action, setAction] = useState(null);
    const [loading, setLoading] = useState(false);
    const webcamRef = useRef(null);

    const refreshAttendance = async () => {
        const res = await api.get('/attendance/today');
        setAttendance(res.data.attendance);
    };

    const captureAndSubmit = useCallback(async () => {
        setLoading(true);
        try {
            const photo = webcamRef.current?.getScreenshot();
            const formData = new FormData();
            if (photo) formData.append('photo_base64', photo);

            if (action === 'checkin') {
                await api.post('/attendance/check-in', formData);
                toast.success('Checked in successfully!');
            } else if (action === 'checkout') {
                await api.post('/attendance/check-out', formData);
                toast.success('Checked out successfully!');
            }
            setShowCamera(false);
            await refreshAttendance();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        } finally {
            setLoading(false);
        }
    }, [action]);

    const handleBreak = async (type) => {
        setLoading(true);
        try {
            if (attendance?.active_break) {
                await api.post('/attendance/break/end');
                toast.success('Break ended');
            } else {
                await api.post('/attendance/break/start', { type });
                toast.success('Break started');
            }
            await refreshAttendance();
        } catch (err) {
            toast.error(err.response?.data?.message || 'Failed');
        } finally {
            setLoading(false);
        }
    };

    const getStatusBadge = (status) => {
        const colors = { present: 'bg-green-100 text-green-700', late: 'bg-yellow-100 text-yellow-700', absent: 'bg-red-100 text-red-700', on_leave: 'bg-blue-100 text-blue-700' };
        return colors[status] || 'bg-gray-100 text-gray-700';
    };

    const now = new Date();
    const isCheckedIn = !!attendance?.check_in;
    const isCheckedOut = !!attendance?.check_out;
    const hasActiveBreak = !!attendance?.activeBreak || attendance?.breaks?.some(b => !b.end_time);

    return (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-100">
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h2 className="font-semibold text-gray-800">Today's Attendance</h2>
                    <p className="text-sm text-gray-500">{format(now, 'EEEE, MMMM d yyyy')}</p>
                </div>
                {attendance && <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize ${getStatusBadge(attendance.status)}`}>{attendance.status}</span>}
            </div>

            <div className="grid grid-cols-3 gap-4 mb-6">
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Check In</p>
                    <p className="text-sm font-semibold text-gray-800">{attendance?.check_in ? format(new Date(attendance.check_in), 'HH:mm') : '--:--'}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Work Hours</p>
                    <p className="text-sm font-semibold text-indigo-600">{attendance?.work_hours ? `${attendance.work_hours}h` : '0h'}</p>
                </div>
                <div className="text-center p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-500 mb-1">Check Out</p>
                    <p className="text-sm font-semibold text-gray-800">{attendance?.check_out ? format(new Date(attendance.check_out), 'HH:mm') : '--:--'}</p>
                </div>
            </div>

            <div className="flex gap-3 flex-wrap">
                {!isCheckedIn && !isCheckedOut && (
                    <button onClick={() => { setAction('checkin'); setShowCamera(true); }}
                        className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                        <PlayIcon className="w-4 h-4" /> Check In
                    </button>
                )}
                {isCheckedIn && !isCheckedOut && (
                    <>
                        <button onClick={() => { setAction('checkout'); setShowCamera(true); }}
                            className="flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors">
                            <StopIcon className="w-4 h-4" /> Check Out
                        </button>
                        <button onClick={() => handleBreak('short')} disabled={loading}
                            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${hasActiveBreak ? 'bg-blue-600 hover:bg-blue-700 text-white' : 'bg-yellow-100 hover:bg-yellow-200 text-yellow-700'}`}>
                            <PauseIcon className="w-4 h-4" />
                            {hasActiveBreak ? 'End Break' : 'Start Break'}
                        </button>
                    </>
                )}
                {isCheckedOut && (
                    <div className="flex items-center gap-2 text-green-600 text-sm font-medium">
                        <span>✓ Day completed</span>
                        <span className="text-gray-500">({attendance.work_hours}h worked)</span>
                    </div>
                )}
            </div>

            {showCamera && (
                <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center z-50 p-4">
                    <div className="bg-white rounded-2xl p-6 w-full max-w-md">
                        <div className="flex items-center justify-between mb-4">
                            <h3 className="font-semibold text-lg capitalize">{action === 'checkin' ? 'Check In' : 'Check Out'}</h3>
                            <button onClick={() => setShowCamera(false)} className="text-gray-500 hover:text-gray-700 text-xl">✕</button>
                        </div>
                        <div className="rounded-xl overflow-hidden mb-4 bg-black">
                            <Webcam ref={webcamRef} screenshotFormat="image/jpeg" className="w-full" videoConstraints={{ facingMode: 'user' }} />
                        </div>
                        <div className="flex gap-3">
                            <button onClick={() => setShowCamera(false)} className="flex-1 border border-gray-300 text-gray-700 py-2 rounded-lg text-sm hover:bg-gray-50">Cancel</button>
                            <button onClick={captureAndSubmit} disabled={loading} className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white py-2 rounded-lg text-sm font-medium disabled:opacity-60">
                                {loading ? 'Processing...' : 'Capture & Submit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
