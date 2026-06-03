<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Department extends Model {
    use SoftDeletes;
    protected $fillable = ['name','code','description','manager_id','is_active'];
    protected $casts = ['is_active' => 'boolean'];
    public function manager() { return $this->belongsTo(User::class, 'manager_id'); }
    public function designations() { return $this->hasMany(Designation::class); }
    public function employees() { return $this->hasMany(EmployeeProfile::class); }
}
