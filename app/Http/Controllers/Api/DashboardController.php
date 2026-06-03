<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Attendance;
use App\Models\LeaveRequest;
use App\Models\Payroll;
use App\Models\Announcement;
use App\Models\HrmNotification;
use Illuminate\Http\Request;
use Carbon\Carbon;

class DashboardController extends Controller
{
    public function adminDashboard(Request $request)
    {
        $today = today();
        $month = now()->month;
        $year = now()->year;

        $totalEmployees = User::whereHas('profile', fn($q) => $q->where('status', 'active'))->count();
        $presentToday = Attendance::whereDate('date', $today)->whereIn('status', ['present', 'late'])->count();
        $onLeaveToday = Attendance::whereDate('date', $today)->where('status', 'on_leave')->count();
        $absentToday = $totalEmployees - $presentToday - $onLeaveToday;

        $pendingLeaves = LeaveRequest::where('status', 'pending')->count();
        $thisMonthPayroll = Payroll::where('month', $month)->where('year', $year)->sum('net_salary');

        $attendanceTrend = Attendance::selectRaw('DATE(date) as date, COUNT(*) as total, SUM(CASE WHEN status IN ("present","late") THEN 1 ELSE 0 END) as present')
            ->whereBetween('date', [now()->subDays(7), today()])
            ->groupBy('date')
            ->orderBy('date')
            ->get();

        $recentJoiners = User::with('profile.department')
            ->whereHas('profile', fn($q) => $q->where('hire_date', '>=', now()->subDays(30)))
            ->latest()
            ->take(5)
            ->get();

        $departmentStats = \App\Models\Department::withCount(['employees as employee_count'])
            ->where('is_active', true)
            ->get();

        $announcements = Announcement::where('is_published', true)
            ->where('publish_date', '<=', today())
            ->where(fn($q) => $q->whereNull('expiry_date')->orWhere('expiry_date', '>=', today()))
            ->latest()
            ->take(5)
            ->get();

        return response()->json([
            'stats' => [
                'total_employees' => $totalEmployees,
                'present_today' => $presentToday,
                'on_leave_today' => $onLeaveToday,
                'absent_today' => max(0, $absentToday),
                'pending_leaves' => $pendingLeaves,
                'monthly_payroll' => $thisMonthPayroll,
                'attendance_rate' => $totalEmployees > 0 ? round(($presentToday / $totalEmployees) * 100, 1) : 0,
            ],
            'attendance_trend' => $attendanceTrend,
            'recent_joiners' => $recentJoiners,
            'department_stats' => $departmentStats,
            'announcements' => $announcements,
        ]);
    }

    public function employeeDashboard(Request $request)
    {
        $user = $request->user();
        $today = today();

        $todayAttendance = Attendance::where('user_id', $user->id)->whereDate('date', $today)->with('breaks')->first();

        $thisMonthAttendance = Attendance::where('user_id', $user->id)
            ->whereMonth('date', now()->month)->whereYear('date', now()->year)
            ->selectRaw('SUM(work_hours) as total_hours, SUM(overtime_hours) as overtime, COUNT(*) as days_worked')
            ->first();

        $leaveBalance = $user->leaveBalances()->with('leaveType')->where('year', now()->year)->get();

        $recentPayslip = Payroll::where('user_id', $user->id)->where('status', 'paid')->latest()->first();

        $upcomingLeaves = LeaveRequest::where('user_id', $user->id)
            ->where('status', 'approved')
            ->where('start_date', '>=', today())
            ->with('leaveType')
            ->take(3)
            ->get();

        $announcements = Announcement::where('is_published', true)
            ->where('publish_date', '<=', today())
            ->where(fn($q) => $q->whereNull('expiry_date')->orWhere('expiry_date', '>=', today()))
            ->latest()
            ->take(5)
            ->get();

        $notifications = HrmNotification::where('user_id', $user->id)
            ->where('is_read', false)
            ->latest()
            ->take(10)
            ->get();

        $dbDriver = config('database.default');
        $monthExpr = $dbDriver === 'sqlite'
            ? "CAST(strftime('%m', date) AS INTEGER)"
            : 'MONTH(date)';

        $monthlyHours = Attendance::where('user_id', $user->id)
            ->whereYear('date', now()->year)
            ->selectRaw("$monthExpr as month, SUM(work_hours) as hours")
            ->groupBy('month')
            ->orderBy('month')
            ->get();

        return response()->json([
            'today_attendance' => $todayAttendance,
            'this_month' => $thisMonthAttendance,
            'leave_balance' => $leaveBalance,
            'recent_payslip' => $recentPayslip,
            'upcoming_leaves' => $upcomingLeaves,
            'announcements' => $announcements,
            'notifications' => $notifications,
            'monthly_hours' => $monthlyHours,
        ]);
    }

    public function notifications(Request $request)
    {
        $notifications = HrmNotification::where('user_id', $request->user()->id)
            ->latest()->paginate(20);
        return response()->json($notifications);
    }

    public function markNotificationRead(Request $request, $id)
    {
        HrmNotification::where('user_id', $request->user()->id)->where('id', $id)->update(['is_read' => true]);
        return response()->json(['message' => 'Marked as read']);
    }

    public function markAllRead(Request $request)
    {
        HrmNotification::where('user_id', $request->user()->id)->update(['is_read' => true]);
        return response()->json(['message' => 'All marked as read']);
    }

    public function announcements(Request $request)
    {
        $query = Announcement::where('is_published', true)
            ->where('publish_date', '<=', today())
            ->where(fn($q) => $q->whereNull('expiry_date')->orWhere('expiry_date', '>=', today()))
            ->with('creator');
        return response()->json($query->latest()->paginate(10));
    }

    public function storeAnnouncement(Request $request)
    {
        $request->validate(['title' => 'required', 'content' => 'required', 'publish_date' => 'required|date']);
        $announcement = Announcement::create([...$request->all(), 'created_by' => $request->user()->id]);
        return response()->json($announcement, 201);
    }
}
