<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '@/services/api';

interface Rol {
  id: number;
  nombre: string;
  descripcion?: string;
}

interface Usuario {
  id: number;
  nombre: string;
  email: string;
  activo: boolean;
  rolId: number;
  rol?: Rol;
}

const tabActiva = ref<'usuarios' | 'roles'>('usuarios');
const usuarios = ref<Usuario[]>([]);
const roles = ref<Rol[]>([]);
const cargando = ref(true);
const errorMsg = ref('');

// Modal Usuario
const mostrarModalUser = ref(false);
const editandoUserId = ref<number | null>(null);
const guardandoUser = ref(false);

const formUserInicial = () => ({
  nombre: '',
  email: '',
  password: '',
  rolId: roles.value[0]?.id ?? 1,
});

const formUser = ref(formUserInicial());

// Modal Rol
const mostrarModalRol = ref(false);
const guardandoRol = ref(false);
const formRol = ref({ nombre: '', descripcion: '' });

async function cargarDatos() {
  cargando.value = true;
  errorMsg.value = '';
  try {
    const [resUsers, resRoles] = await Promise.all([
      api.get('/usuarios'),
      api.get('/roles'),
    ]);
    usuarios.value = resUsers.data;
    roles.value = resRoles.data;
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al cargar usuarios y roles';
  } finally {
    cargando.value = false;
  }
}

function abrirNuevoUsuario() {
  editandoUserId.value = null;
  formUser.value = formUserInicial();
  mostrarModalUser.value = true;
}

function abrirEditarUsuario(u: Usuario) {
  editandoUserId.value = u.id;
  formUser.value = {
    nombre: u.nombre,
    email: u.email,
    password: '',
    rolId: u.rolId,
  };
  mostrarModalUser.value = true;
}

async function guardarUsuario() {
  guardandoUser.value = true;
  errorMsg.value = '';
  try {
    const payload: any = {
      nombre: formUser.value.nombre,
      email: formUser.value.email,
      rolId: Number(formUser.value.rolId),
    };
    if (formUser.value.password.trim()) {
      payload.password = formUser.value.password;
    }

    if (editandoUserId.value) {
      await api.patch(`/usuarios/${editandoUserId.value}`, payload);
    } else {
      await api.post('/usuarios', payload);
    }

    mostrarModalUser.value = false;
    await cargarDatos();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar usuario';
  } finally {
    guardandoUser.value = false;
  }
}

async function desactivarUsuario(u: Usuario) {
  if (!confirm(`¿Desea desactivar al usuario "${u.nombre}"?`)) return;
  try {
    await api.delete(`/usuarios/${u.id}`);
    await cargarDatos();
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al desactivar usuario';
  }
}

function abrirNuevoRol() {
  formRol.value = { nombre: '', descripcion: '' };
  mostrarModalRol.value = true;
}

async function guardarRol() {
  guardandoRol.value = true;
  errorMsg.value = '';
  try {
    await api.post('/roles', formRol.value);
    mostrarModalRol.value = false;
    await cargarDatos();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al crear rol';
  } finally {
    guardandoRol.value = false;
  }
}

onMounted(cargarDatos);
</script>

<template>
  <div>
    <div class="header">
      <h1>Gestión de Usuarios y Roles</h1>
    </div>

    <div class="tabs">
      <button
        :class="['tab', { active: tabActiva === 'usuarios' }]"
        @click="tabActiva = 'usuarios'"
      >
        Usuarios ({{ usuarios.length }})
      </button>
      <button
        :class="['tab', { active: tabActiva === 'roles' }]"
        @click="tabActiva = 'roles'"
      >
        Roles ({{ roles.length }})
      </button>
    </div>

    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    <p v-if="cargando">Cargando datos...</p>

    <!-- PESTAÑA USUARIOS -->
    <section v-else-if="tabActiva === 'usuarios'" class="panel">
      <div class="panel-header">
        <h2>Usuarios del Sistema</h2>
        <button class="btn-primary" @click="abrirNuevoUsuario">+ Nuevo Usuario</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="u in usuarios" :key="u.id" :class="{ inactivo: !u.activo }">
            <td><strong>{{ u.nombre }}</strong></td>
            <td>{{ u.email }}</td>
            <td>
              <span class="badge-rol">{{ u.rol?.nombre || `Rol #${u.rolId}` }}</span>
            </td>
            <td>{{ u.activo ? 'Activo' : 'Inactivo' }}</td>
            <td class="actions">
              <button class="btn-sm btn-edit" @click="abrirEditarUsuario(u)">Editar</button>
              <button
                v-if="u.activo"
                class="btn-sm btn-delete"
                @click="desactivarUsuario(u)"
              >
                Desactivar
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- PESTAÑA ROLES -->
    <section v-else class="panel">
      <div class="panel-header">
        <h2>Roles Registrados</h2>
        <button class="btn-primary" @click="abrirNuevoRol">+ Nuevo Rol</button>
      </div>

      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Nombre del Rol</th>
            <th>Descripción</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="r in roles" :key="r.id">
            <td>{{ r.id }}</td>
            <td><strong>{{ r.nombre }}</strong></td>
            <td>{{ r.descripcion || '-' }}</td>
          </tr>
        </tbody>
      </table>
    </section>

    <!-- Modal Usuario -->
    <div v-if="mostrarModalUser" class="modal-backdrop">
      <div class="modal">
        <h2>{{ editandoUserId ? 'Editar Usuario' : 'Registrar Nuevo Usuario' }}</h2>
        <form @submit.prevent="guardarUsuario" class="form-grid">
          <div class="field full">
            <label>Nombre completo *</label>
            <input v-model="formUser.nombre" required />
          </div>

          <div class="field full">
            <label>Correo electrónico *</label>
            <input v-model="formUser.email" type="email" required />
          </div>

          <div class="field">
            <label>
              Contraseña {{ editandoUserId ? '(dejar vacío para no cambiar)' : '*' }}
            </label>
            <input
              v-model="formUser.password"
              type="password"
              :required="!editandoUserId"
              minlength="6"
            />
          </div>

          <div class="field">
            <label>Rol *</label>
            <select v-model.number="formUser.rolId" required>
              <option v-for="r in roles" :key="r.id" :value="r.id">
                {{ r.nombre }}
              </option>
            </select>
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalUser = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoUser">
              {{ guardandoUser ? 'Guardando...' : 'Guardar Usuario' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Rol -->
    <div v-if="mostrarModalRol" class="modal-backdrop">
      <div class="modal">
        <h2>Crear Nuevo Rol</h2>
        <form @submit.prevent="guardarRol" class="form-grid">
          <div class="field full">
            <label>Nombre del Rol *</label>
            <input v-model="formRol.nombre" required placeholder="Ej. tecnicoAcreditacion" />
          </div>

          <div class="field full">
            <label>Descripción</label>
            <textarea v-model="formRol.descripcion" rows="2"></textarea>
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalRol = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoRol">
              {{ guardandoRol ? 'Guardando...' : 'Guardar Rol' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.header {
  margin-bottom: 1rem;
}
h1 {
  margin: 0;
  color: #1e293b;
}
.tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
}
.tab {
  padding: 0.6rem 1.1rem;
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.tab.active {
  background: #2563eb;
  color: white;
  border-color: #2563eb;
}
.panel {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  overflow-x: auto;
}
.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
.panel-header h2 {
  margin: 0;
  font-size: 1.1rem;
  color: #1e293b;
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.9rem;
}
th,
td {
  text-align: left;
  padding: 0.7rem;
  border-bottom: 1px solid #e2e8f0;
}
th {
  background: #f8fafc;
  color: #475569;
  font-weight: 600;
}
tr.inactivo {
  opacity: 0.55;
}
.badge-rol {
  background: #eff6ff;
  color: #1d4ed8;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.78rem;
  font-weight: 600;
}
.actions {
  display: flex;
  gap: 0.35rem;
}
.btn-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.55rem 1rem;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.btn-secondary {
  background: #e2e8f0;
  color: #1e293b;
  border: none;
  padding: 0.55rem 1rem;
  border-radius: 6px;
  cursor: pointer;
}
.btn-sm {
  padding: 0.3rem 0.6rem;
  border: none;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
}
.btn-edit {
  background: #f59e0b;
  color: white;
}
.btn-delete {
  background: #dc2626;
  color: white;
}
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  z-index: 50;
}
.modal {
  background: white;
  border-radius: 10px;
  padding: 1.5rem;
  width: 100%;
  max-width: 520px;
}
.modal h2 {
  margin: 0 0 1rem;
  color: #1e293b;
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.85rem;
}
.field {
  display: flex;
  flex-direction: column;
}
.field.full {
  grid-column: 1 / -1;
}
.field label {
  font-size: 0.8rem;
  font-weight: 600;
  margin-bottom: 0.25rem;
  color: #334155;
}
.field input,
.field select,
.field textarea {
  padding: 0.5rem 0.65rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.9rem;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.6rem;
  margin-top: 0.5rem;
}
.error {
  color: #dc2626;
}
</style>