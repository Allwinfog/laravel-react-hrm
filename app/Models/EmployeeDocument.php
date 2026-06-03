<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class EmployeeDocument extends Model {
    protected $fillable = ['user_id','name','type','file_path','file_size','expiry_date'];
    protected $casts = ['expiry_date' => 'date'];
    public function user() { return $this->belongsTo(User::class); }
}
