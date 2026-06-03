<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Announcement extends Model {
    use SoftDeletes;
    protected $fillable = ['title','content','priority','created_by','publish_date','expiry_date','target_departments','is_published'];
    protected $casts = ['publish_date' => 'date','expiry_date' => 'date','target_departments' => 'array','is_published' => 'boolean'];
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }
}
