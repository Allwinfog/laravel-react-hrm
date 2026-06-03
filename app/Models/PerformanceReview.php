<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class PerformanceReview extends Model {
    protected $fillable = ['user_id','reviewer_id','period','overall_rating','criteria_ratings','strengths','improvements','goals','comments','status'];
    protected $casts = ['criteria_ratings' => 'array', 'overall_rating' => 'decimal:1'];
    public function user() { return $this->belongsTo(User::class); }
    public function reviewer() { return $this->belongsTo(User::class, 'reviewer_id'); }
}
