<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class Attendance extends Model {
    protected $fillable = [
        'user_id','date','check_in','check_out','check_in_photo','check_out_photo',
        'check_in_location','check_out_location','work_hours','break_hours','overtime_hours','status','notes'
    ];
    protected $casts = [
        'date' => 'date',
        'check_in' => 'datetime',
        'check_out' => 'datetime',
        'work_hours' => 'decimal:2',
        'break_hours' => 'decimal:2',
        'overtime_hours' => 'decimal:2',
    ];
    public function user() { return $this->belongsTo(User::class); }
    public function breaks() { return $this->hasMany(AttendanceBreak::class); }
    public function activeBreak() { return $this->hasOne(AttendanceBreak::class)->whereNull('end_time'); }
}
