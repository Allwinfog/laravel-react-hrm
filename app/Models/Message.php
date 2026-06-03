<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Message extends Model {
    use SoftDeletes;
    protected $fillable = ['chat_room_id','user_id','content','type','attachment','attachment_name','reply_to','is_edited','edited_at'];
    protected $casts = ['is_edited' => 'boolean', 'edited_at' => 'datetime'];
    public function user() { return $this->belongsTo(User::class)->select(['id','name','email']); }
    public function room() { return $this->belongsTo(ChatRoom::class, 'chat_room_id'); }
    public function replyMessage() { return $this->belongsTo(Message::class, 'reply_to'); }
}
