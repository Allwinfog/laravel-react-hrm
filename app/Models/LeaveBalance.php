<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class LeaveBalance extends Model {
    protected $fillable = ['user_id','leave_type_id','year','total_days','used_days','pending_days','remaining_days'];
    protected $casts = ['total_days' => 'decimal:2','used_days' => 'decimal:2','pending_days' => 'decimal:2','remaining_days' => 'decimal:2'];
    public function user() { return $this->belongsTo(User::class); }
    public function leaveType() { return $this->belongsTo(LeaveType::class); }
}
