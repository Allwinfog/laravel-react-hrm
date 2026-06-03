<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class SalaryComponent extends Model {
    protected $fillable = ['salary_structure_id','name','type','calculation_type','value','based_on','is_taxable','order'];
    protected $casts = ['is_taxable' => 'boolean', 'value' => 'decimal:2'];
    public function structure() { return $this->belongsTo(SalaryStructure::class, 'salary_structure_id'); }
}
