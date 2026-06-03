<?php
namespace Database\Seeders;

use App\Models\User;
use App\Models\Department;
use App\Models\Designation;
use App\Models\EmployeeProfile;
use App\Models\LeaveType;
use App\Models\LeaveBalance;
use App\Models\EmployeeSalary;
use App\Models\Holiday;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;
use Spatie\Permission\Models\Permission;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // Roles
        $roles = ['admin', 'hr', 'manager', 'employee'];
        foreach ($roles as $role) {
            Role::firstOrCreate(['name' => $role]);
        }

        // Departments
        $departments = [
            ['name' => 'Engineering', 'code' => 'ENG', 'description' => 'Software Engineering'],
            ['name' => 'Human Resources', 'code' => 'HR', 'description' => 'HR & Admin'],
            ['name' => 'Finance', 'code' => 'FIN', 'description' => 'Finance & Accounting'],
            ['name' => 'Marketing', 'code' => 'MKT', 'description' => 'Marketing & Sales'],
            ['name' => 'Operations', 'code' => 'OPS', 'description' => 'Operations'],
        ];
        foreach ($departments as $dept) {
            Department::firstOrCreate(['code' => $dept['code']], $dept);
        }

        // Designations
        $designations = [
            ['name' => 'Software Engineer', 'department_id' => 1, 'min_salary' => 60000, 'max_salary' => 120000],
            ['name' => 'Senior Engineer', 'department_id' => 1, 'min_salary' => 90000, 'max_salary' => 180000],
            ['name' => 'Engineering Manager', 'department_id' => 1, 'min_salary' => 120000, 'max_salary' => 250000],
            ['name' => 'HR Manager', 'department_id' => 2, 'min_salary' => 60000, 'max_salary' => 120000],
            ['name' => 'HR Executive', 'department_id' => 2, 'min_salary' => 40000, 'max_salary' => 80000],
            ['name' => 'Finance Manager', 'department_id' => 3, 'min_salary' => 80000, 'max_salary' => 150000],
            ['name' => 'Accountant', 'department_id' => 3, 'min_salary' => 40000, 'max_salary' => 80000],
            ['name' => 'Marketing Manager', 'department_id' => 4, 'min_salary' => 70000, 'max_salary' => 130000],
        ];
        foreach ($designations as $desig) {
            Designation::firstOrCreate(['name' => $desig['name'], 'department_id' => $desig['department_id']], $desig);
        }

        // Leave Types
        $leaveTypes = [
            ['name' => 'Annual Leave', 'code' => 'AL', 'days_allowed' => 21, 'is_paid' => true, 'carry_forward' => true, 'max_carry_forward' => 10, 'color' => '#10B981'],
            ['name' => 'Sick Leave', 'code' => 'SL', 'days_allowed' => 10, 'is_paid' => true, 'carry_forward' => false, 'color' => '#EF4444'],
            ['name' => 'Casual Leave', 'code' => 'CL', 'days_allowed' => 7, 'is_paid' => true, 'carry_forward' => false, 'color' => '#F59E0B'],
            ['name' => 'Maternity Leave', 'code' => 'ML', 'days_allowed' => 90, 'is_paid' => true, 'carry_forward' => false, 'color' => '#EC4899'],
            ['name' => 'Paternity Leave', 'code' => 'PL', 'days_allowed' => 15, 'is_paid' => true, 'carry_forward' => false, 'color' => '#6366F1'],
            ['name' => 'Unpaid Leave', 'code' => 'UL', 'days_allowed' => 30, 'is_paid' => false, 'carry_forward' => false, 'color' => '#9CA3AF'],
        ];
        foreach ($leaveTypes as $lt) {
            LeaveType::firstOrCreate(['code' => $lt['code']], $lt);
        }

        // Admin user
        $admin = User::firstOrCreate(
            ['email' => 'admin@hrm.com'],
            ['name' => 'System Admin', 'password' => Hash::make('password'), 'is_active' => true]
        );
        $admin->assignRole('admin');
        EmployeeProfile::firstOrCreate(
            ['user_id' => $admin->id],
            [
                'employee_id' => 'EMP0001',
                'department_id' => 2,
                'designation_id' => 4,
                'hire_date' => '2020-01-01',
                'employment_type' => 'full_time',
                'status' => 'active',
            ]
        );

        // HR user
        $hr = User::firstOrCreate(
            ['email' => 'hr@hrm.com'],
            ['name' => 'HR Manager', 'password' => Hash::make('password'), 'is_active' => true]
        );
        $hr->assignRole('hr');
        EmployeeProfile::firstOrCreate(
            ['user_id' => $hr->id],
            [
                'employee_id' => 'EMP0002',
                'department_id' => 2,
                'designation_id' => 4,
                'hire_date' => '2021-01-15',
                'employment_type' => 'full_time',
                'status' => 'active',
            ]
        );

        // Sample employee
        $emp = User::firstOrCreate(
            ['email' => 'john@hrm.com'],
            ['name' => 'John Doe', 'password' => Hash::make('password'), 'is_active' => true]
        );
        $emp->assignRole('employee');
        EmployeeProfile::firstOrCreate(
            ['user_id' => $emp->id],
            [
                'employee_id' => 'EMP0003',
                'department_id' => 1,
                'designation_id' => 1,
                'hire_date' => '2022-03-01',
                'employment_type' => 'full_time',
                'status' => 'active',
                'phone' => '+1234567890',
                'date_of_birth' => '1992-05-15',
                'gender' => 'male',
            ]
        );

        // Assign salaries
        foreach ([$admin, $hr, $emp] as $user) {
            EmployeeSalary::firstOrCreate(
                ['user_id' => $user->id, 'is_current' => true],
                [
                    'basic_salary' => 80000,
                    'hra' => 20000,
                    'transport_allowance' => 5000,
                    'medical_allowance' => 3000,
                    'other_allowances' => 2000,
                    'pf_deduction' => 9600,
                    'tax_deduction' => 5000,
                    'other_deductions' => 0,
                    'effective_from' => '2024-01-01',
                ]
            );

            // Leave balances
            foreach (LeaveType::all() as $lt) {
                LeaveBalance::firstOrCreate(
                    ['user_id' => $user->id, 'leave_type_id' => $lt->id, 'year' => now()->year],
                    [
                        'total_days' => $lt->days_allowed,
                        'used_days' => 0,
                        'pending_days' => 0,
                        'remaining_days' => $lt->days_allowed,
                    ]
                );
            }
        }

        // Holidays
        $holidays = [
            ['name' => 'New Year', 'date' => now()->year . '-01-01', 'type' => 'public'],
            ['name' => 'Independence Day', 'date' => now()->year . '-08-15', 'type' => 'national'],
            ['name' => 'Christmas', 'date' => now()->year . '-12-25', 'type' => 'public'],
        ];
        foreach ($holidays as $h) {
            Holiday::firstOrCreate(['date' => $h['date']], $h);
        }

        $this->command->info('HRM database seeded successfully!');
        $this->command->info('Admin: admin@hrm.com / password');
        $this->command->info('HR: hr@hrm.com / password');
        $this->command->info('Employee: john@hrm.com / password');
    }
}
