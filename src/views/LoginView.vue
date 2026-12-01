<script setup lang="ts">
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const router = useRouter();
const authStore = useAuthStore();

const email = ref('');
const password = ref('');
const errorMsg = ref('');
const cargando = ref(false);

async function iniciarSesion() {
  errorMsg.value = '';
  cargando.value = true;
  try {
    await authStore.login(email.value, password.value);
    router.push('/');
  } catch (err: any) {
    errorMsg.value =
      err.response?.data?.message || 'Credenciales incorrectas o servidor sin conexión';
  } finally {
    cargando.value = false;
  }
}
</script>

<template>
  <div class="login-container">
    <form class="login-card" @submit.prevent="iniciarSesion">
      <h2>RUDECAI - Acceso</h2>
      <p class="subtitle">Sistema de Acreditación y Control de Centros</p>

      <div class="field">
        <label for="email">Correo electrónico</label>
        <input
          id="email"
          v-model="email"
          type="email"
          required
          placeholder="usuario@sedeges.gob.bo"
        />
      </div>

      <div class="field">
        <label for="password">Contraseña</label>
        <input
          id="password"
          v-model="password"
          type="password"
          required
          placeholder="••••••••"
        />
      </div>

      <p v-if="errorMsg" class="error">{{ errorMsg }}</p>

      <button type="submit" :disabled="cargando">
        {{ cargando ? 'Ingresando...' : 'Iniciar sesión' }}
      </button>
    </form>
  </div>
</template>

<style scoped>
.login-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f1f5f9;
  font-family: system-ui, sans-serif;
}
.login-card {
  background: white;
  padding: 2rem;
  border-radius: 10px;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  width: 100%;
  max-width: 380px;
}
h2 {
  margin: 0 0 0.25rem;
  color: #1e293b;
}
.subtitle {
  margin: 0 0 1.5rem;
  font-size: 0.9rem;
  color: #64748b;
}
.field {
  margin-bottom: 1rem;
  display: flex;
  flex-direction: column;
}
label {
  font-size: 0.85rem;
  font-weight: 600;
  margin-bottom: 0.35rem;
  color: #334155;
}
input {
  padding: 0.6rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.95rem;
}
button {
  width: 100%;
  padding: 0.7rem;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 6px;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
}
button:disabled {
  background: #93c5fd;
  cursor: not-allowed;
}
.error {
  color: #dc2626;
  font-size: 0.85rem;
  margin-bottom: 1rem;
}
</style>