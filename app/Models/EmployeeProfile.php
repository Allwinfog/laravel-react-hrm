<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class EmployeeProfile extends Model {
    use SoftDeletes;
    protected $fillable = [
        'user_id','employee_id','department_id','designation_id','manager_id',
        'phone','emergency_contact','emergency_phone','address','date_of_birth',
        'gender','hire_date','termination_date','employment_type','status',
        'profile_photo','national_id','passport_number','bank_name','bank_account',
        'tax_id','documents'
    ];
    protected $casts = ['date_of_birth' => 'date', 'hire_date' => 'date', 'termination_date' => 'date', 'documents' => 'array'];
    public function user() { return $this->belongsTo(User::class); }
    public function department() { return $this->belongsTo(Department::class); }
    public function designation() { return $this->belongsTo(Designation::class); }
    public function manager() { return $this->belongsTo(User::class, 'manager_id'); }
}
