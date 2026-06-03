<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class AttendanceBreak extends Model {
    protected $fillable = ['attendance_id','start_time','end_time','duration_minutes','type'];
    protected $casts = ['start_time' => 'datetime', 'end_time' => 'datetime'];
    public function attendance() { return $this->belongsTo(Attendance::class); }
}
