import React, { useState, useEffect, useRef, useCallback } from 'react';
import api from '../api/axios';
import useAuthStore from '../store/authStore';
import Echo from 'laravel-echo';
import Pusher from 'pusher-js';
import { PaperAirplaneIcon, PlusIcon, MagnifyingGlassIcon, UserGroupIcon, PaperClipIcon } from '@heroicons/react/24/outline';
import { format } from 'date-fns';

window.Pusher = Pusher;

export default function ChatPage() {
    const { user } = useAuthStore();
    const [rooms, setRooms] = useState([]);
    const [activeRoom, setActiveRoom] = useState(null);
    const [messages, setMessages] = useState([]);
    const [message, setMessage] = useState('');
    const [users, setUsers] = useState([]);
    const [showNewChat, setShowNewChat] = useState(false);
    const [searchUser, setSearchUser] = useState('');
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef(null);
    const echoRef = useRef(null);

    useEffect(() => {
        loadRooms();
        loadUsers();
        setupEcho();
        return () => echoRef.current?.disconnect();
    }, []);

    useEffect(() => {
        if (activeRoom) {
            loadMessages(activeRoom.id);
            joinChannel(activeRoom.id);
        }
    }, [activeRoom?.id]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    const setupEcho = () => {
        if (!window.PUSHER_APP_KEY) return;
        echoRef.current = new Echo({
            broadcaster: 'pusher',
            key: import.meta.env.VITE_PUSHER_APP_KEY,
            cluster: import.meta.env.VITE_PUSHER_APP_CLUSTER,
            encrypted: true,
            authEndpoint: '/broadcasting/auth',
            auth: { headers: { Authorization: `Bearer ${localStorage.getItem('hrm_token')}` } },
        });
    };

    const joinChannel = (roomId) => {
        if (!echoRef.current) return;
        echoRef.current.join(`chat.${roomId}`)
            .listen('.message.sent', (e) => {
                setMessages(prev => [...prev, e.message]);
            });
    };

    const loadRooms = async () => {
        const res = await api.get('/chat/rooms');
        setRooms(res.data || []);
    };

    const loadUsers = async () => {
        const res = await api.get('/chat/users');
        setUsers(res.data || []);
    };

    const loadMessages = async (roomId) => {
        setLoading(true);
        const res = await api.get(`/chat/rooms/${roomId}/messages`);
        setMessages((res.data.data || []).reverse());
        setLoading(false);
    };

    const startChat = async (userId) => {
        const res = await api.post('/chat/rooms', { type: 'direct', member_ids: [userId] });
        const room = res.data.room;
        setRooms(prev => {
            const exists = prev.find(r => r.id === room.id);
            return exists ? prev : [room, ...prev];
        });
        setActiveRoom(room);
        setShowNewChat(false);
    };

    const sendMessage = async (e) => {
        e.preventDefault();
        if (!message.trim() || !activeRoom || sending) return;
        setSending(true);
        try {
            const res = await api.post(`/chat/rooms/${activeRoom.id}/messages`, { content: message });
            setMessages(prev => [...prev, res.data.message]);
            setMessage('');
            loadRooms();
        } finally {
            setSending(false);
        }
    };

    const filteredUsers = users.filter(u => u.name.toLowerCase().includes(searchUser.toLowerCase()));

    return (
        <div className="flex h-[calc(100vh-8rem)] bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            {/* Sidebar */}
            <div className="w-72 flex-shrink-0 border-r flex flex-col">
                <div className="p-4 border-b">
                    <div className="flex items-center justify-between mb-3">
                        <h2 className="font-semibold text-gray-800">Messages</h2>
                        <button onClick={() => setShowNewChat(!showNewChat)} className="p-1.5 rounded-lg hover:bg-gray-100 text-gray-500">
                            <PlusIcon className="w-5 h-5" />
                        </button>
                    </div>
                    {showNewChat && (
                        <div className="mb-3">
                            <div className="relative">
                                <MagnifyingGlassIcon className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input value={searchUser} onChange={e => setSearchUser(e.target.value)} placeholder="Search employees..." className="w-full pl-8 pr-3 py-2 border rounded-lg text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                            </div>
                            <div className="mt-2 max-h-40 overflow-y-auto border rounded-lg">
                                {filteredUsers.map(u => (
                                    <button key={u.id} onClick={() => startChat(u.id)} className="w-full flex items-center gap-2 px-3 py-2 hover:bg-gray-50 text-sm">
                                        <div className="w-7 h-7 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-medium flex-shrink-0">{u.name[0]}</div>
                                        <span className="truncate">{u.name}</span>
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
                <div className="flex-1 overflow-y-auto">
                    {rooms.map(room => (
                        <button key={room.id} onClick={() => setActiveRoom(room)}
                            className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 border-b border-gray-50 ${activeRoom?.id === room.id ? 'bg-indigo-50 border-indigo-100' : ''}`}>
                            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium flex-shrink-0">
                                {room.type === 'group' ? <UserGroupIcon className="w-5 h-5" /> : (room.display_name || room.name || 'C')[0].toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1 text-left">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-medium text-gray-800 truncate">{room.display_name || room.name || 'Chat'}</p>
                                    {room.last_message && <span className="text-xs text-gray-400 flex-shrink-0">{format(new Date(room.last_message.created_at), 'HH:mm')}</span>}
                                </div>
                                <p className="text-xs text-gray-500 truncate">{room.last_message?.content || 'Start a conversation'}</p>
                            </div>
                            {room.unread_count > 0 && (
                                <span className="w-5 h-5 bg-indigo-600 text-white text-xs rounded-full flex items-center justify-center flex-shrink-0">{room.unread_count}</span>
                            )}
                        </button>
                    ))}
                    {rooms.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full p-6 text-center">
                            <p className="text-gray-400 text-sm">No conversations yet</p>
                            <p className="text-gray-400 text-xs mt-1">Click + to start chatting</p>
                        </div>
                    )}
                </div>
            </div>

            {/* Chat Area */}
            {activeRoom ? (
                <div className="flex-1 flex flex-col">
                    <div className="p-4 border-b flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-medium">
                            {(activeRoom.display_name || activeRoom.name || 'C')[0].toUpperCase()}
                        </div>
                        <div>
                            <p className="font-medium text-gray-800">{activeRoom.display_name || activeRoom.name}</p>
                            <p className="text-xs text-green-500">Online</p>
                        </div>
                    </div>

                    <div className="flex-1 overflow-y-auto p-4 space-y-4">
                        {loading ? (
                            <div className="flex justify-center py-8"><div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div></div>
                        ) : messages.map((msg, idx) => {
                            const isMe = msg.user_id === user?.id;
                            return (
                                <div key={msg.id || idx} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                                    {!isMe && (
                                        <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-medium mr-2 flex-shrink-0 self-end">
                                            {msg.user?.name?.[0]}
                                        </div>
                                    )}
                                    <div className={`max-w-xs lg:max-w-md ${isMe ? 'items-end' : 'items-start'} flex flex-col`}>
                                        {!isMe && <span className="text-xs text-gray-500 mb-1 ml-1">{msg.user?.name}</span>}
                                        <div className={`px-4 py-2 rounded-2xl text-sm ${isMe ? 'bg-indigo-600 text-white rounded-br-sm' : 'bg-gray-100 text-gray-800 rounded-bl-sm'}`}>
                                            {msg.content}
                                        </div>
                                        <span className="text-xs text-gray-400 mt-1 mx-1">{msg.created_at ? format(new Date(msg.created_at), 'HH:mm') : ''}</span>
                                    </div>
                                </div>
                            );
                        })}
                        <div ref={messagesEndRef} />
                    </div>

                    <form onSubmit={sendMessage} className="p-4 border-t flex gap-3">
                        <input value={message} onChange={e => setMessage(e.target.value)} placeholder="Type a message..." className="flex-1 border rounded-full px-4 py-2 text-sm outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
                        <button type="submit" disabled={!message.trim() || sending} className="w-10 h-10 bg-indigo-600 hover:bg-indigo-700 text-white rounded-full flex items-center justify-center disabled:opacity-40 flex-shrink-0 transition-colors">
                            <PaperAirplaneIcon className="w-4 h-4" />
                        </button>
                    </form>
                </div>
            ) : (
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <UserGroupIcon className="w-8 h-8 text-gray-400" />
                        </div>
                        <p className="text-gray-500 font-medium">Select a conversation</p>
                        <p className="text-gray-400 text-sm mt-1">Choose from your existing chats or start a new one</p>
                    </div>
                </div>
            )}
        </div>
    );
}
