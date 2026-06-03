<?php
namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChatRoom;
use App\Models\Message;
use App\Models\User;
use App\Events\MessageSent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

class ChatController extends Controller
{
    public function rooms(Request $request)
    {
        $userId = $request->user()->id;
        $rooms = $request->user()->chatRooms()
            ->with(['lastMessage.user', 'members.profile'])
            ->get()
            ->map(function($room) use ($userId) {
                if ($room->type === 'direct') {
                    $other = $room->members->where('id', '!=', $userId)->first();
                    if ($other) {
                        $room->display_name = $other->name;
                        $room->display_avatar = $other->profile?->profile_photo;
                    }
                }
                $pivot = $room->members->where('id', $userId)->first()?->pivot;
                $lastRead = $pivot?->last_read_at;
                $room->unread_count = $room->messages()
                    ->where('user_id', '!=', $userId)
                    ->when($lastRead, fn($q) => $q->where('created_at', '>', $lastRead))
                    ->count();
                return $room;
            });

        return response()->json($rooms);
    }

    public function createRoom(Request $request)
    {
        $request->validate([
            'type' => 'required|in:direct,group,department',
            'member_ids' => 'required|array|min:1',
            'name' => 'nullable|string',
        ]);

        if ($request->type === 'direct') {
            $otherId = $request->member_ids[0];
            $existing = ChatRoom::where('type', 'direct')
                ->whereHas('members', fn($q) => $q->where('user_id', $request->user()->id))
                ->whereHas('members', fn($q) => $q->where('user_id', $otherId))
                ->first();

            if ($existing) {
                return response()->json(['room' => $existing->load(['members', 'lastMessage.user'])]);
            }
        }

        $room = ChatRoom::create([
            'name' => $request->name,
            'type' => $request->type,
            'created_by' => $request->user()->id,
        ]);

        $members = array_unique(array_merge($request->member_ids, [$request->user()->id]));
        foreach ($members as $userId) {
            $role = $userId == $request->user()->id ? 'admin' : 'member';
            $room->members()->attach($userId, ['role' => $role]);
        }

        return response()->json(['room' => $room->load(['members', 'lastMessage.user'])], 201);
    }

    public function messages(Request $request, ChatRoom $room)
    {
        if (!$room->members->contains($request->user()->id)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $messages = $room->messages()
            ->with(['user', 'replyMessage.user'])
            ->orderBy('created_at', 'desc')
            ->paginate(50);

        // Mark as read
        $room->members()->updateExistingPivot($request->user()->id, ['last_read_at' => now()]);

        return response()->json($messages);
    }

    public function sendMessage(Request $request, ChatRoom $room)
    {
        $request->validate([
            'content' => 'required_without:attachment|nullable|string',
            'type' => 'in:text,image,file',
        ]);

        if (!$room->members->contains($request->user()->id)) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }

        $attachment = null;
        $attachmentName = null;
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $attachmentName = $file->getClientOriginalName();
            $attachment = $file->store('chat/attachments', 'public');
        }

        $message = Message::create([
            'chat_room_id' => $room->id,
            'user_id' => $request->user()->id,
            'content' => $request->content ?? '',
            'type' => $request->type ?? 'text',
            'attachment' => $attachment,
            'attachment_name' => $attachmentName,
            'reply_to' => $request->reply_to,
        ]);

        $message->load(['user', 'replyMessage.user']);

        broadcast(new MessageSent($message))->toOthers();

        return response()->json(['message' => $message], 201);
    }

    public function deleteMessage(Request $request, Message $message)
    {
        if ($message->user_id !== $request->user()->id && !$request->user()->hasRole('admin')) {
            return response()->json(['message' => 'Unauthorized'], 403);
        }
        $message->delete();
        return response()->json(['message' => 'Message deleted']);
    }

    public function users(Request $request)
    {
        $users = User::where('id', '!=', $request->user()->id)
            ->where('is_active', true)
            ->with(['profile'])
            ->when($request->search, fn($q) => $q->where('name', 'like', "%{$request->search}%"))
            ->get();

        return response()->json($users);
    }
}
