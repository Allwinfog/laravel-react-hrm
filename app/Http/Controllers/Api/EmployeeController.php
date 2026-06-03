<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\EmployeeProfile;
use App\Models\Department;
use App\Models\Designation;
use App\Models\LeaveBalance;
use App\Models\LeaveType;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class EmployeeController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with(['profile.department', 'profile.designation', 'roles'])
            ->whereHas('profile');

        if ($request->search) {
            $query->where(function($q) use ($request) {
                $q->where('name', 'like', "%{$request->search}%")
                  ->orWhere('email', 'like', "%{$request->search}%")
                  ->orWhereHas('profile', fn($p) => $p->where('employee_id', 'like', "%{$request->search}%"));
            });
        }

        if ($request->department_id) {
            $query->whereHas('profile', fn($p) => $p->where('department_id', $request->department_id));
        }

        if ($request->status) {
            $query->whereHas('profile', fn($p) => $p->where('status', $request->status));
        }

        if ($request->employment_type) {
            $query->whereHas('profile', fn($p) => $p->where('employment_type', $request->employment_type));
        }

        return response()->json($query->paginate($request->per_page ?? 20));
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string',
            'email' => 'required|email|unique:users',
            'department_id' => 'required|exists:departments,id',
            'designation_id' => 'required|exists:designations,id',
            'hire_date' => 'required|date',
            'employment_type' => 'required|in:full_time,part_time,contract,intern',
            'phone' => 'nullable|string',
        ]);

        $employeeId = $this->generateEmployeeId();

        $user = User::create([
            'name' => $request->name,
            'email' => $request->email,
            'password' => Hash::make($request->password ?? Str::random(10)),
            'is_active' => true,
        ]);

        $photoPath = null;
        if ($request->hasFile('profile_photo')) {
            $photoPath = $request->file('profile_photo')->store('employees/photos', 'public');
        }

        $profile = EmployeeProfile::create([
            'user_id' => $user->id,
            'employee_id' => $employeeId,
            'department_id' => $request->department_id,
            'designation_id' => $request->designation_id,
            'manager_id' => $request->manager_id,
            'phone' => $request->phone,
            'emergency_contact' => $request->emergency_contact,
            'emergency_phone' => $request->emergency_phone,
            'address' => $request->address,
            'date_of_birth' => $request->date_of_birth,
            'gender' => $request->gender,
            'hire_date' => $request->hire_date,
            'employment_type' => $request->employment_type,
            'status' => 'active',
            'profile_photo' => $photoPath,
            'national_id' => $request->national_id,
            'bank_name' => $request->bank_name,
            'bank_account' => $request->bank_account,
            'tax_id' => $request->tax_id,
        ]);

        $user->assignRole($request->role ?? 'employee');

        // Initialize leave balances
        $this->initializeLeaveBalances($user->id);

        return response()->json([
            'message' => 'Employee created successfully',
            'user' => $user->load(['profile.department', 'profile.designation', 'roles']),
        ], 201);
    }

    public function show(User $user)
    {
        return response()->json($user->load([
            'profile.department', 'profile.designation', 'profile.manager',
            'roles', 'currentSalary', 'leaveBalances.leaveType'
        ]));
    }

    public function update(Request $request, User $user)
    {
        $request->validate([
            'name' => 'sometimes|string',
            'email' => 'sometimes|email|unique:users,email,' . $user->id,
        ]);

        $user->update($request->only(['name', 'email', 'is_active']));

        if ($request->hasFile('profile_photo')) {
            $photoPath = $request->file('profile_photo')->store('employees/photos', 'public');
            $request->merge(['profile_photo' => $photoPath]);
        }

        if ($user->profile) {
            $user->profile->update($request->only([
                'department_id', 'designation_id', 'manager_id', 'phone',
                'emergency_contact', 'emergency_phone', 'address', 'date_of_birth',
                'gender', 'hire_date', 'employment_type', 'status', 'profile_photo',
                'national_id', 'bank_name', 'bank_account', 'tax_id',
            ]));
        }

        if ($request->role) {
            $user->syncRoles([$request->role]);
        }

        return response()->json(['message' => 'Employee updated', 'user' => $user->fresh(['profile.department', 'profile.designation', 'roles'])]);
    }

    public function destroy(User $user)
    {
        $user->profile?->delete();
        $user->delete();
        return response()->json(['message' => 'Employee deleted']);
    }

    public function departments()
    {
        return response()->json(Department::with(['manager', 'designations'])->where('is_active', true)->get());
    }

    public function storeDepartment(Request $request)
    {
        $request->validate(['name' => 'required', 'code' => 'required|unique:departments']);
        $dept = Department::create($request->all());
        return response()->json($dept, 201);
    }

    public function updateDepartment(Request $request, Department $department)
    {
        $department->update($request->all());
        return response()->json($department);
    }

    public function designations(Request $request)
    {
        $query = Designation::with('department')->where('is_active', true);
        if ($request->department_id) $query->where('department_id', $request->department_id);
        return response()->json($query->get());
    }

    public function storeDesignation(Request $request)
    {
        $request->validate(['name' => 'required', 'department_id' => 'required|exists:departments,id']);
        $designation = Designation::create($request->all());
        return response()->json($designation->load('department'), 201);
    }

    private function generateEmployeeId(): string
    {
        $count = EmployeeProfile::count() + 1;
        return 'EMP' . str_pad($count, 4, '0', STR_PAD_LEFT);
    }

    private function initializeLeaveBalances(int $userId): void
    {
        $leaveTypes = LeaveType::where('is_active', true)->get();
        foreach ($leaveTypes as $type) {
            LeaveBalance::create([
                'user_id' => $userId,
                'leave_type_id' => $type->id,
                'year' => now()->year,
                'total_days' => $type->days_allowed,
                'used_days' => 0,
                'pending_days' => 0,
                'remaining_days' => $type->days_allowed,
            ]);
        }
    }
}
