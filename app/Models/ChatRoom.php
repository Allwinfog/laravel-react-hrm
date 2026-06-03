<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;

class ChatRoom extends Model {
    protected $fillable = ['name','type','avatar','created_by','is_active'];
    protected $casts = ['is_active' => 'boolean'];
    public function members() { return $this->belongsToMany(User::class, 'chat_room_members')->withPivot(['role','last_read_at','is_muted'])->withTimestamps(); }
    public function messages() { return $this->hasMany(Message::class)->latest(); }
    public function lastMessage() { return $this->hasOne(Message::class)->latest(); }
    public function creator() { return $this->belongsTo(User::class, 'created_by'); }
    public function unreadCount($userId) {
        return $this->messages()->where('user_id', '!=', $userId)
            ->where(function($q) use ($userId) {
                $member = $this->members()->where('user_id', $userId)->first();
                if ($member && $member->pivot->last_read_at) {
                    $q->where('created_at', '>', $member->pivot->last_read_at);
                }
            })->count();
    }
}
