<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class LeaveRequest extends Model {
    use SoftDeletes;
    protected $fillable = [
        'user_id','leave_type_id','start_date','end_date','days','reason','status',
        'approved_by','approved_at','rejection_reason','document','is_half_day','half_day_type'
    ];
    protected $casts = ['start_date' => 'date','end_date' => 'date','approved_at' => 'datetime','is_half_day' => 'boolean'];
    public function user() { return $this->belongsTo(User::class); }
    public function leaveType() { return $this->belongsTo(LeaveType::class); }
    public function approvedBy() { return $this->belongsTo(User::class, 'approved_by'); }
}
