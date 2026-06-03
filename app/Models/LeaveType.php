<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class LeaveType extends Model {
    protected $fillable = ['name','code','days_allowed','is_paid','carry_forward','max_carry_forward','color','requires_document','is_active'];
    protected $casts = ['is_paid' => 'boolean', 'carry_forward' => 'boolean', 'requires_document' => 'boolean', 'is_active' => 'boolean'];
    public function leaveRequests() { return $this->hasMany(LeaveRequest::class); }
    public function leaveBalances() { return $this->hasMany(LeaveBalance::class); }
}
