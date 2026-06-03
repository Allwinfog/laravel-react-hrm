<?php

use Illuminate\Support\Facades\Broadcast;

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (int) $user->id === (int) $id;
});

Broadcast::channel('chat.{roomId}', function ($user, $roomId) {
    return $user->chatRooms()->where('chat_rooms.id', $roomId)->exists()
        ? ['id' => $user->id, 'name' => $user->name]
        : false;
});
