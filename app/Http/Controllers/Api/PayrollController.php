<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Payroll;
use App\Models\User;
use App\Models\Attendance;
use App\Models\EmployeeSalary;
use App\Models\Holiday;
use Illuminate\Http\Request;
use Carbon\Carbon;

class PayrollController extends Controller
{
    public function index(Request $request)
    {
        $query = Payroll::with(['user.profile.department']);

        if ($request->month) $query->where('month', $request->month);
        if ($request->year) $query->where('year', $request->year);
        if ($request->status) $query->where('status', $request->status);
        if ($request->user_id) $query->where('user_id', $request->user_id);

        if (!$request->user()->hasAnyRole(['admin', 'hr'])) {
            $query->where('user_id', $request->user()->id);
        }

        return response()->json($query->latest()->paginate(20));
    }

    public function generate(Request $request)
    {
        $request->validate([
            'month' => 'required|integer|between:1,12',
            'year' => 'required|integer',
        ]);

        $month = $request->month;
        $year = $request->year;

        $employees = User::whereHas('profile', fn($q) => $q->where('status', 'active'))
            ->with(['profile', 'currentSalary'])
            ->get();

        $generated = 0;
        foreach ($employees as $employee) {
            if (!$employee->currentSalary) continue;

            $existing = Payroll::where(['user_id' => $employee->id, 'month' => $month, 'year' => $year])->first();
            if ($existing && $existing->status !== 'draft') continue;

            $payroll = $this->calculatePayroll($employee, $month, $year);
            Payroll::updateOrCreate(
                ['user_id' => $employee->id, 'month' => $month, 'year' => $year],
                $payroll
            );
            $generated++;
        }

        return response()->json(['message' => "Payroll generated for {$generated} employees"]);
    }

    public function show(Payroll $payroll)
    {
        return response()->json($payroll->load(['user.profile.department', 'user.profile.designation']));
    }

    public function approve(Request $request, Payroll $payroll)
    {
        if ($payroll->status !== 'draft') {
            return response()->json(['message' => 'Payroll already processed'], 422);
        }
        $payroll->update(['status' => 'approved']);
        return response()->json(['message' => 'Payroll approved']);
    }

    public function markPaid(Request $request, Payroll $payroll)
    {
        $request->validate(['payment_date' => 'required|date']);
        $payroll->update(['status' => 'paid', 'payment_date' => $request->payment_date]);
        return response()->json(['message' => 'Payroll marked as paid']);
    }

    public function updateBonus(Request $request, Payroll $payroll)
    {
        $request->validate(['bonus' => 'required|numeric|min:0']);
        $payroll->bonus = $request->bonus;
        $payroll->gross_salary = $payroll->total_earnings + $request->bonus;
        $payroll->net_salary = $payroll->gross_salary - $payroll->total_deductions;
        $payroll->save();
        return response()->json(['message' => 'Bonus updated', 'payroll' => $payroll]);
    }

    public function salaryStructures()
    {
        return response()->json(\App\Models\SalaryStructure::with('components')->get());
    }

    public function employeeSalaries(Request $request)
    {
        $query = EmployeeSalary::with(['user.profile', 'structure'])->where('is_current', true);
        if ($request->user_id) $query->where('user_id', $request->user_id);
        return response()->json($query->get());
    }

    public function assignSalary(Request $request)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id',
            'basic_salary' => 'required|numeric|min:0',
            'effective_from' => 'required|date',
        ]);

        EmployeeSalary::where('user_id', $request->user_id)->update(['is_current' => false]);

        $salary = EmployeeSalary::create([
            'user_id' => $request->user_id,
            'salary_structure_id' => $request->salary_structure_id,
            'basic_salary' => $request->basic_salary,
            'hra' => $request->hra ?? 0,
            'transport_allowance' => $request->transport_allowance ?? 0,
            'medical_allowance' => $request->medical_allowance ?? 0,
            'other_allowances' => $request->other_allowances ?? 0,
            'pf_deduction' => $request->pf_deduction ?? 0,
            'tax_deduction' => $request->tax_deduction ?? 0,
            'other_deductions' => $request->other_deductions ?? 0,
            'effective_from' => $request->effective_from,
            'is_current' => true,
        ]);

        return response()->json(['message' => 'Salary assigned', 'salary' => $salary], 201);
    }

    public function mySalarySlip(Request $request)
    {
        $query = Payroll::where('user_id', $request->user()->id)->with(['user.profile.department']);
        if ($request->month) $query->where('month', $request->month);
        if ($request->year) $query->where('year', $request->year);
        return response()->json($query->get());
    }

    private function calculatePayroll(User $employee, int $month, int $year): array
    {
        $salary = $employee->currentSalary;
        $daysInMonth = Carbon::createFromDate($year, $month, 1)->daysInMonth;
        $workingDays = $this->getWorkingDays($year, $month);

        $attendance = Attendance::where('user_id', $employee->id)
            ->whereMonth('date', $month)->whereYear('date', $year)
            ->get();

        $presentDays = $attendance->whereIn('status', ['present', 'late'])->count();
        $halfDays = $attendance->where('status', 'half_day')->count();
        $absentDays = $workingDays - $presentDays - $halfDays - $attendance->where('status', 'on_leave')->count();
        $totalHours = $attendance->sum('work_hours');
        $overtimeHours = $attendance->sum('overtime_hours');

        $effectiveDays = $presentDays + ($halfDays * 0.5) + $attendance->where('status', 'on_leave')->count();
        $dailyRate = $workingDays > 0 ? $salary->basic_salary / $workingDays : 0;

        $earnings = [
            'basic' => round($dailyRate * $effectiveDays, 2),
            'hra' => round(($salary->hra / $workingDays) * $effectiveDays, 2),
            'transport' => $salary->transport_allowance,
            'medical' => $salary->medical_allowance,
            'other' => $salary->other_allowances,
            'overtime' => round($overtimeHours * ($dailyRate / 8), 2),
        ];

        $deductions = [
            'pf' => $salary->pf_deduction,
            'tax' => $salary->tax_deduction,
            'other' => $salary->other_deductions,
            'absent_deduction' => round($dailyRate * max(0, $absentDays), 2),
        ];

        $totalEarnings = array_sum($earnings);
        $totalDeductions = array_sum($deductions);

        return [
            'basic_salary' => $salary->basic_salary,
            'total_earnings' => $totalEarnings,
            'total_deductions' => $totalDeductions,
            'gross_salary' => $totalEarnings,
            'net_salary' => $totalEarnings - $totalDeductions,
            'overtime_pay' => $earnings['overtime'],
            'bonus' => 0,
            'working_days' => $workingDays,
            'present_days' => $presentDays,
            'absent_days' => max(0, $absentDays),
            'leave_days' => $attendance->where('status', 'on_leave')->count(),
            'total_hours' => $totalHours,
            'overtime_hours' => $overtimeHours,
            'components' => ['earnings' => $earnings, 'deductions' => $deductions],
            'status' => 'draft',
        ];
    }

    private function getWorkingDays(int $year, int $month): int
    {
        $start = Carbon::createFromDate($year, $month, 1);
        $end = $start->copy()->endOfMonth();
        $holidays = Holiday::whereBetween('date', [$start, $end])->count();
        $weekdays = 0;
        while ($start->lte($end)) {
            if (!$start->isWeekend()) $weekdays++;
            $start->addDay();
        }
        return $weekdays - $holidays;
    }
}
