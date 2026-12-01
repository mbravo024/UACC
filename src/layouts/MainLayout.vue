<script setup lang="ts">
import { computed } from 'vue';
import { useRouter, RouterLink, RouterView } from 'vue-router';
import { useAuthStore } from '@/stores/auth';

const authStore = useAuthStore();
const router = useRouter();

const puedeVerUsuarios = computed(() =>
  ['administrador', 'jefeUACC'].includes(authStore.rol),
);

function salir() {
  authStore.logout();
  router.push('/login');
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <h2>RUDECAI</h2>
        <span>SEDEGES - UACC</span>
      </div>

      <nav class="menu">
        <RouterLink to="/" class="menu-item" active-class="active" exact>
          Tablero de Alertas
        </RouterLink>
        <RouterLink to="/centros" class="menu-item" active-class="active">
          Centros
        </RouterLink>
        <RouterLink
          v-if="puedeVerUsuarios"
          to="/usuarios"
          class="menu-item"
          active-class="active"
        >
          Usuarios y Roles
        </RouterLink>
      </nav>

      <div class="user-box">
        <p class="user-name">{{ authStore.usuario?.nombre || 'Usuario' }}</p>
        <p class="user-role">{{ authStore.rol }}</p>
        <button class="btn-logout" @click="salir">Cerrar sesión</button>
      </div>
    </aside>

    <main class="content">
      <RouterView />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
  font-family: system-ui, sans-serif;
  background: #f1f5f9;
}
.sidebar {
  width: 240px;
  background: #1e293b;
  color: #f8fafc;
  display: flex;
  flex-direction: column;
  padding: 1.5rem 1rem;
}
.brand h2 {
  margin: 0;
  font-size: 1.4rem;
  letter-spacing: 1px;
}
.brand span {
  font-size: 0.75rem;
  color: #94a3b8;
}
.menu {
  margin-top: 2rem;
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  flex: 1;
}
.menu-item {
  color: #cbd5e1;
  text-decoration: none;
  padding: 0.65rem 0.9rem;
  border-radius: 6px;
  font-size: 0.95rem;
  transition: background 0.15s;
}
.menu-item:hover {
  background: #334155;
  color: #fff;
}
.menu-item.active {
  background: #2563eb;
  color: #fff;
  font-weight: 600;
}
.user-box {
  border-top: 1px solid #334155;
  padding-top: 1rem;
}
.user-name {
  margin: 0;
  font-weight: 600;
  font-size: 0.9rem;
}
.user-role {
  margin: 0.2rem 0 0.8rem;
  font-size: 0.78rem;
  color: #94a3b8;
}
.btn-logout {
  width: 100%;
  padding: 0.5rem;
  background: #dc2626;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.85rem;
}
.btn-logout:hover {
  background: #b91c1c;
}
.content {
  flex: 1;
  padding: 2rem;
  overflow-y: auto;
}
</style>