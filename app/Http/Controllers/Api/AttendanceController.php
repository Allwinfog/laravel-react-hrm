<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Attendance;
use App\Models\AttendanceBreak;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Carbon\Carbon;

class AttendanceController extends Controller
{
    public function checkIn(Request $request)
    {
        $user = $request->user();
        $today = today();

        $attendance = Attendance::where('user_id', $user->id)->whereDate('date', $today)->first();

        if ($attendance && $attendance->check_in) {
            return response()->json(['message' => 'Already checked in today'], 422);
        }

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('attendance/checkin', 'public');
        } elseif ($request->photo_base64) {
            $image = base64_decode(preg_replace('#^data:image/\w+;base64,#i', '', $request->photo_base64));
            $filename = 'attendance/checkin/' . $user->id . '_' . $today->format('Y-m-d') . '.jpg';
            Storage::disk('public')->put($filename, $image);
            $photoPath = $filename;
        }

        $attendance = Attendance::updateOrCreate(
            ['user_id' => $user->id, 'date' => $today],
            [
                'check_in' => now(),
                'check_in_photo' => $photoPath,
                'check_in_location' => $request->location,
                'status' => $this->determineStatus(),
            ]
        );

        return response()->json(['message' => 'Checked in successfully', 'attendance' => $attendance]);
    }

    public function checkOut(Request $request)
    {
        $user = $request->user();
        $attendance = Attendance::where('user_id', $user->id)->whereDate('date', today())->first();

        if (!$attendance || !$attendance->check_in) {
            return response()->json(['message' => 'Not checked in today'], 422);
        }

        if ($attendance->check_out) {
            return response()->json(['message' => 'Already checked out'], 422);
        }

        // End any active break
        $activeBreak = $attendance->activeBreak;
        if ($activeBreak) {
            $activeBreak->update([
                'end_time' => now(),
                'duration_minutes' => now()->diffInMinutes($activeBreak->start_time)
            ]);
        }

        $photoPath = null;
        if ($request->hasFile('photo')) {
            $photoPath = $request->file('photo')->store('attendance/checkout', 'public');
        } elseif ($request->photo_base64) {
            $image = base64_decode(preg_replace('#^data:image/\w+;base64,#i', '', $request->photo_base64));
            $filename = 'attendance/checkout/' . $user->id . '_' . today()->format('Y-m-d') . '.jpg';
            Storage::disk('public')->put($filename, $image);
            $photoPath = $filename;
        }

        $checkIn = Carbon::parse($attendance->check_in);
        $checkOut = now();
        $totalMinutes = $checkIn->diffInMinutes($checkOut);

        $breakMinutes = $attendance->breaks()->whereNotNull('end_time')->sum('duration_minutes');
        $workMinutes = $totalMinutes - $breakMinutes;
        $workHours = round($workMinutes / 60, 2);
        $standardHours = 8;
        $overtimeHours = max(0, round($workHours - $standardHours, 2));

        $attendance->update([
            'check_out' => $checkOut,
            'check_out_photo' => $photoPath,
            'check_out_location' => $request->location,
            'work_hours' => $workHours,
            'break_hours' => round($breakMinutes / 60, 2),
            'overtime_hours' => $overtimeHours,
        ]);

        return response()->json(['message' => 'Checked out successfully', 'attendance' => $attendance->fresh(['breaks'])]);
    }

    public function startBreak(Request $request)
    {
        $user = $request->user();
        $attendance = Attendance::where('user_id', $user->id)->whereDate('date', today())->first();

        if (!$attendance || !$attendance->check_in || $attendance->check_out) {
            return response()->json(['message' => 'Invalid attendance state'], 422);
        }

        if ($attendance->activeBreak) {
            return response()->json(['message' => 'Break already active'], 422);
        }

        $break = AttendanceBreak::create([
            'attendance_id' => $attendance->id,
            'start_time' => now(),
            'type' => $request->type ?? 'short',
        ]);

        return response()->json(['message' => 'Break started', 'break' => $break]);
    }

    public function endBreak(Request $request)
    {
        $user = $request->user();
        $attendance = Attendance::where('user_id', $user->id)->whereDate('date', today())->first();

        if (!$attendance) {
            return response()->json(['message' => 'No attendance found'], 422);
        }

        $activeBreak = $attendance->activeBreak;
        if (!$activeBreak) {
            return response()->json(['message' => 'No active break'], 422);
        }

        $duration = now()->diffInMinutes($activeBreak->start_time);
        $activeBreak->update(['end_time' => now(), 'duration_minutes' => $duration]);

        return response()->json(['message' => 'Break ended', 'break' => $activeBreak, 'duration_minutes' => $duration]);
    }

    public function today(Request $request)
    {
        $attendance = Attendance::where('user_id', $request->user()->id)
            ->whereDate('date', today())
            ->with('breaks')
            ->first();

        return response()->json(['attendance' => $attendance]);
    }

    public function myAttendance(Request $request)
    {
        $query = Attendance::where('user_id', $request->user()->id)
            ->with('breaks')
            ->orderBy('date', 'desc');

        if ($request->month && $request->year) {
            $query->whereMonth('date', $request->month)->whereYear('date', $request->year);
        }

        return response()->json(['data' => $query->paginate(31)]);
    }

    public function index(Request $request)
    {
        $query = Attendance::with(['user.profile'])->orderBy('date', 'desc');

        if ($request->date) $query->whereDate('date', $request->date);
        if ($request->user_id) $query->where('user_id', $request->user_id);
        if ($request->month && $request->year) {
            $query->whereMonth('date', $request->month)->whereYear('date', $request->year);
        }
        if ($request->status) $query->where('status', $request->status);

        return response()->json(['data' => $query->paginate(50)]);
    }

    public function summary(Request $request)
    {
        $month = $request->month ?? now()->month;
        $year = $request->year ?? now()->year;

        $stats = Attendance::where('user_id', $request->user()->id)
            ->whereMonth('date', $month)->whereYear('date', $year)
            ->selectRaw('
                COUNT(*) as total_days,
                SUM(CASE WHEN status = "present" THEN 1 ELSE 0 END) as present_days,
                SUM(CASE WHEN status = "absent" THEN 1 ELSE 0 END) as absent_days,
                SUM(CASE WHEN status = "late" THEN 1 ELSE 0 END) as late_days,
                SUM(CASE WHEN status = "half_day" THEN 1 ELSE 0 END) as half_days,
                SUM(work_hours) as total_work_hours,
                SUM(overtime_hours) as total_overtime,
                AVG(work_hours) as avg_work_hours
            ')->first();

        return response()->json(['summary' => $stats]);
    }

    private function determineStatus(): string
    {
        $hour = now()->hour;
        $minute = now()->minute;
        if ($hour > 9 || ($hour === 9 && $minute > 30)) return 'late';
        return 'present';
    }

    public function manualEntry(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'date' => 'required|date',
            'check_in' => 'nullable|date_format:H:i',
            'check_out' => 'nullable|date_format:H:i',
            'status' => 'required|in:present,absent,late,half_day,on_leave,holiday',
        ]);

        $checkIn = $request->check_in ? Carbon::parse($request->date . ' ' . $request->check_in) : null;
        $checkOut = $request->check_out ? Carbon::parse($request->date . ' ' . $request->check_out) : null;
        $workHours = 0;
        if ($checkIn && $checkOut) {
            $workHours = round($checkIn->diffInMinutes($checkOut) / 60, 2);
        }

        $attendance = Attendance::updateOrCreate(
            ['user_id' => $request->user_id, 'date' => $request->date],
            ['check_in' => $checkIn, 'check_out' => $checkOut, 'work_hours' => $workHours, 'status' => $request->status, 'notes' => $request->notes]
        );

        return response()->json(['message' => 'Attendance updated', 'attendance' => $attendance]);
    }
}
