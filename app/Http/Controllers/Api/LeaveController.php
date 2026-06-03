<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\LeaveRequest;
use App\Models\LeaveType;
use App\Models\LeaveBalance;
use App\Models\HrmNotification;
use Illuminate\Http\Request;
use Carbon\Carbon;

class LeaveController extends Controller
{
    public function types()
    {
        return response()->json(LeaveType::where('is_active', true)->get());
    }

    public function balances(Request $request)
    {
        $userId = $request->user_id ?? $request->user()->id;
        $year = $request->year ?? now()->year;
        $balances = LeaveBalance::where('user_id', $userId)->where('year', $year)->with('leaveType')->get();
        return response()->json($balances);
    }

    public function index(Request $request)
    {
        $query = LeaveRequest::with(['user.profile', 'leaveType', 'approvedBy']);

        if (!$request->user()->hasRole('admin') && !$request->user()->hasRole('hr')) {
            $query->where('user_id', $request->user()->id);
        }

        if ($request->status) $query->where('status', $request->status);
        if ($request->user_id) $query->where('user_id', $request->user_id);
        if ($request->year) $query->whereYear('start_date', $request->year);

        return response()->json($query->latest()->paginate(20));
    }

    public function store(Request $request)
    {
        $request->validate([
            'leave_type_id' => 'required|exists:leave_types,id',
            'start_date' => 'required|date|after_or_equal:today',
            'end_date' => 'required|date|after_or_equal:start_date',
            'reason' => 'required|string|min:10',
            'is_half_day' => 'boolean',
        ]);

        $leaveType = LeaveType::findOrFail($request->leave_type_id);
        $days = $this->calculateDays($request->start_date, $request->end_date, $request->is_half_day);

        $balance = LeaveBalance::where([
            'user_id' => $request->user()->id,
            'leave_type_id' => $request->leave_type_id,
            'year' => now()->year,
        ])->first();

        if ($balance && $balance->remaining_days < $days) {
            return response()->json(['message' => "Insufficient leave balance. Available: {$balance->remaining_days} days"], 422);
        }

        $document = null;
        if ($request->hasFile('document')) {
            $document = $request->file('document')->store('leave-documents', 'public');
        }

        $leave = LeaveRequest::create([
            'user_id' => $request->user()->id,
            'leave_type_id' => $request->leave_type_id,
            'start_date' => $request->start_date,
            'end_date' => $request->end_date,
            'days' => $days,
            'reason' => $request->reason,
            'status' => 'pending',
            'document' => $document,
            'is_half_day' => $request->is_half_day ?? false,
            'half_day_type' => $request->half_day_type,
        ]);

        if ($balance) {
            $balance->increment('pending_days', $days);
            $balance->decrement('remaining_days', $days);
        }

        return response()->json(['message' => 'Leave request submitted', 'leave' => $leave->load(['leaveType'])], 201);
    }

    public function approve(Request $request, LeaveRequest $leave)
    {
        if ($leave->status !== 'pending') {
            return response()->json(['message' => 'Leave already processed'], 422);
        }

        $leave->update([
            'status' => 'approved',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
        ]);

        $balance = LeaveBalance::where([
            'user_id' => $leave->user_id,
            'leave_type_id' => $leave->leave_type_id,
            'year' => $leave->start_date->year,
        ])->first();

        if ($balance) {
            $balance->decrement('pending_days', $leave->days);
            $balance->increment('used_days', $leave->days);
        }

        HrmNotification::create([
            'user_id' => $leave->user_id,
            'title' => 'Leave Approved',
            'message' => "Your {$leave->leaveType->name} request has been approved.",
            'type' => 'leave_approved',
        ]);

        return response()->json(['message' => 'Leave approved', 'leave' => $leave->fresh(['leaveType', 'approvedBy'])]);
    }

    public function reject(Request $request, LeaveRequest $leave)
    {
        $request->validate(['rejection_reason' => 'required|string']);

        if ($leave->status !== 'pending') {
            return response()->json(['message' => 'Leave already processed'], 422);
        }

        $leave->update([
            'status' => 'rejected',
            'approved_by' => $request->user()->id,
            'approved_at' => now(),
            'rejection_reason' => $request->rejection_reason,
        ]);

        $balance = LeaveBalance::where([
            'user_id' => $leave->user_id,
            'leave_type_id' => $leave->leave_type_id,
            'year' => $leave->start_date->year,
        ])->first();

        if ($balance) {
            $balance->decrement('pending_days', $leave->days);
            $balance->increment('remaining_days', $leave->days);
        }

        HrmNotification::create([
            'user_id' => $leave->user_id,
            'title' => 'Leave Rejected',
            'message' => "Your leave request was rejected. Reason: {$request->rejection_reason}",
            'type' => 'leave_rejected',
        ]);

        return response()->json(['message' => 'Leave rejected']);
    }

    public function cancel(Request $request, LeaveRequest $leave)
    {
        if ($leave->user_id !== $request->user()->id) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        if (!in_array($leave->status, ['pending', 'approved'])) {
            return response()->json(['message' => 'Cannot cancel this leave'], 422);
        }

        $balance = LeaveBalance::where([
            'user_id' => $leave->user_id,
            'leave_type_id' => $leave->leave_type_id,
            'year' => $leave->start_date->year,
        ])->first();

        if ($balance) {
            if ($leave->status === 'pending') {
                $balance->decrement('pending_days', $leave->days);
            } elseif ($leave->status === 'approved') {
                $balance->decrement('used_days', $leave->days);
            }
            $balance->increment('remaining_days', $leave->days);
        }

        $leave->update(['status' => 'cancelled']);
        return response()->json(['message' => 'Leave cancelled']);
    }

    private function calculateDays($startDate, $endDate, $isHalfDay = false): float
    {
        if ($isHalfDay) return 0.5;
        $start = Carbon::parse($startDate);
        $end = Carbon::parse($endDate);
        $days = 0;
        while ($start->lte($end)) {
            if (!$start->isWeekend()) $days++;
            $start->addDay();
        }
        return $days;
    }

    public function leaveTypes(Request $request)
    {
        return response()->json(LeaveType::all());
    }

    public function storeLeaveType(Request $request)
    {
        $request->validate(['name' => 'required', 'code' => 'required|unique:leave_types', 'days_allowed' => 'required|integer']);
        $leaveType = LeaveType::create($request->all());
        return response()->json($leaveType, 201);
    }

    public function updateLeaveType(Request $request, LeaveType $leaveType)
    {
        $leaveType->update($request->all());
        return response()->json($leaveType);
    }
}
