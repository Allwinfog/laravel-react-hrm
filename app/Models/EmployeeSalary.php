<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class EmployeeSalary extends Model {
    protected $fillable = [
        'user_id','salary_structure_id','basic_salary','hra','transport_allowance',
        'medical_allowance','other_allowances','pf_deduction','tax_deduction','other_deductions',
        'effective_from','effective_to','is_current'
    ];
    protected $casts = ['effective_from' => 'date','effective_to' => 'date','is_current' => 'boolean'];
    public function user() { return $this->belongsTo(User::class); }
    public function structure() { return $this->belongsTo(SalaryStructure::class, 'salary_structure_id'); }
    public function getGrossSalaryAttribute() {
        return $this->basic_salary + $this->hra + $this->transport_allowance + $this->medical_allowance + $this->other_allowances;
    }
    public function getNetSalaryAttribute() {
        return $this->gross_salary - $this->pf_deduction - $this->tax_deduction - $this->other_deductions;
    }
}
