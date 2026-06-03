<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SalaryStructure extends Model {
    protected $fillable = ['name','designation_id','is_active'];
    protected $casts = ['is_active' => 'boolean'];
    public function components() { return $this->hasMany(SalaryComponent::class)->orderBy('order'); }
    public function designation() { return $this->belongsTo(Designation::class); }
}
