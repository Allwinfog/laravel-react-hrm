<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\AttendanceController;
use App\Http\Controllers\Api\EmployeeController;
use App\Http\Controllers\Api\LeaveController;
use App\Http\Controllers\Api\PayrollController;
use App\Http\Controllers\Api\ChatController;
use App\Http\Controllers\Api\DashboardController;
use App\Http\Controllers\Api\HolidayController;
use App\Http\Controllers\Api\PerformanceController;
use Illuminate\Support\Facades\Route;

Route::post('/login', [AuthController::class, 'login']);

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    Route::get('/dashboard/admin', [DashboardController::class, 'adminDashboard']);
    Route::get('/dashboard/employee', [DashboardController::class, 'employeeDashboard']);
    Route::get('/notifications', [DashboardController::class, 'notifications']);
    Route::post('/notifications/{id}/read', [DashboardController::class, 'markNotificationRead']);
    Route::post('/notifications/read-all', [DashboardController::class, 'markAllRead']);
    Route::get('/announcements', [DashboardController::class, 'announcements']);
    Route::post('/announcements', [DashboardController::class, 'storeAnnouncement']);

    Route::post('/attendance/check-in', [AttendanceController::class, 'checkIn']);
    Route::post('/attendance/check-out', [AttendanceController::class, 'checkOut']);
    Route::post('/attendance/break/start', [AttendanceController::class, 'startBreak']);
    Route::post('/attendance/break/end', [AttendanceController::class, 'endBreak']);
    Route::get('/attendance/today', [AttendanceController::class, 'today']);
    Route::get('/attendance/my', [AttendanceController::class, 'myAttendance']);
    Route::get('/attendance/summary', [AttendanceController::class, 'summary']);
    Route::get('/attendance', [AttendanceController::class, 'index']);
    Route::post('/attendance/manual', [AttendanceController::class, 'manualEntry']);

    Route::get('/employees', [EmployeeController::class, 'index']);
    Route::post('/employees', [EmployeeController::class, 'store']);
    Route::get('/employees/{user}', [EmployeeController::class, 'show']);
    Route::put('/employees/{user}', [EmployeeController::class, 'update']);
    Route::delete('/employees/{user}', [EmployeeController::class, 'destroy']);

    Route::get('/departments', [EmployeeController::class, 'departments']);
    Route::post('/departments', [EmployeeController::class, 'storeDepartment']);
    Route::put('/departments/{department}', [EmployeeController::class, 'updateDepartment']);
    Route::get('/designations', [EmployeeController::class, 'designations']);
    Route::post('/designations', [EmployeeController::class, 'storeDesignation']);

    Route::get('/leave/types', [LeaveController::class, 'types']);
    Route::get('/leave/balances', [LeaveController::class, 'balances']);
    Route::get('/leave/requests', [LeaveController::class, 'index']);
    Route::post('/leave/requests', [LeaveController::class, 'store']);
    Route::post('/leave/requests/{leave}/approve', [LeaveController::class, 'approve']);
    Route::post('/leave/requests/{leave}/reject', [LeaveController::class, 'reject']);
    Route::post('/leave/requests/{leave}/cancel', [LeaveController::class, 'cancel']);
    Route::get('/leave/types/all', [LeaveController::class, 'leaveTypes']);
    Route::post('/leave/types', [LeaveController::class, 'storeLeaveType']);
    Route::put('/leave/types/{leaveType}', [LeaveController::class, 'updateLeaveType']);

    Route::get('/payroll', [PayrollController::class, 'index']);
    Route::post('/payroll/generate', [PayrollController::class, 'generate']);
    Route::get('/payroll/salary-structures', [PayrollController::class, 'salaryStructures']);
    Route::get('/payroll/employee-salaries', [PayrollController::class, 'employeeSalaries']);
    Route::post('/payroll/assign-salary', [PayrollController::class, 'assignSalary']);
    Route::get('/payroll/my-slips', [PayrollController::class, 'mySalarySlip']);
    Route::get('/payroll/{payroll}', [PayrollController::class, 'show']);
    Route::post('/payroll/{payroll}/approve', [PayrollController::class, 'approve']);
    Route::post('/payroll/{payroll}/mark-paid', [PayrollController::class, 'markPaid']);
    Route::post('/payroll/{payroll}/bonus', [PayrollController::class, 'updateBonus']);

    Route::get('/chat/rooms', [ChatController::class, 'rooms']);
    Route::post('/chat/rooms', [ChatController::class, 'createRoom']);
    Route::get('/chat/rooms/{room}/messages', [ChatController::class, 'messages']);
    Route::post('/chat/rooms/{room}/messages', [ChatController::class, 'sendMessage']);
    Route::delete('/chat/messages/{message}', [ChatController::class, 'deleteMessage']);
    Route::get('/chat/users', [ChatController::class, 'users']);

    Route::get('/holidays', [HolidayController::class, 'index']);
    Route::post('/holidays', [HolidayController::class, 'store']);
    Route::put('/holidays/{holiday}', [HolidayController::class, 'update']);
    Route::delete('/holidays/{holiday}', [HolidayController::class, 'destroy']);

    Route::get('/performance', [PerformanceController::class, 'index']);
    Route::post('/performance', [PerformanceController::class, 'store']);
    Route::put('/performance/{review}', [PerformanceController::class, 'update']);
});
