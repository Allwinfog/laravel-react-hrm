<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Payroll extends Model {
    protected $fillable = [
        'user_id','month','year','basic_salary','total_earnings','total_deductions',
        'gross_salary','net_salary','overtime_pay','bonus','working_days','present_days',
        'absent_days','leave_days','total_hours','overtime_hours','components','status','payment_date','notes'
    ];
    protected $casts = ['components' => 'array', 'payment_date' => 'date'];
    public function user() { return $this->belongsTo(User::class)->with('profile'); }
}
