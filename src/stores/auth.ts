import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import api from '@/services/api';

export interface UsuarioSesion {
  id: number;
  nombre: string;
  email: string;
  rol: string;
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token'));
  const usuario = ref<UsuarioSesion | null>(
    localStorage.getItem('usuario')
      ? JSON.parse(localStorage.getItem('usuario')!)
      : null,
  );

  const estaAutenticado = computed(() => !!token.value);
  const rol = computed(() => usuario.value?.rol ?? '');

  async function login(email: string, password: string) {
    const { data } = await api.post('/auth/login', { email, password });

    token.value = data.access_token;
    usuario.value = data.usuario ?? null;

    localStorage.setItem('token', data.access_token);
    if (data.usuario) {
      localStorage.setItem('usuario', JSON.stringify(data.usuario));
    }
  }

  function logout() {
    token.value = null;
    usuario.value = null;
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');
  }

  return { token, usuario, estaAutenticado, rol, login, logout };
});