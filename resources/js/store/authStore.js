import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '../api/axios';

const useAuthStore = create(persist(
    (set, get) => ({
        user: null,
        token: null,
        isAuthenticated: false,

        login: async (email, password) => {
            const res = await api.post('/login', { email, password });
            const { token, user } = res.data;
            localStorage.setItem('hrm_token', token);
            set({ user, token, isAuthenticated: true });
            return user;
        },

        logout: async () => {
            try { await api.post('/logout'); } catch {}
            localStorage.removeItem('hrm_token');
            set({ user: null, token: null, isAuthenticated: false });
        },

        refreshUser: async () => {
            const res = await api.get('/me');
            set({ user: res.data });
            return res.data;
        },

        hasRole: (role) => {
            const user = get().user;
            return user?.roles?.some(r => r.name === role) ?? false;
        },

        isAdmin: () => get().hasRole('admin'),
        isHR: () => get().hasRole('hr') || get().hasRole('admin'),
        isManager: () => get().hasRole('manager') || get().isHR(),
    }),
    { name: 'hrm-auth', partialize: (state) => ({ user: state.user, token: state.token, isAuthenticated: state.isAuthenticated }) }
));

export default useAuthStore;
