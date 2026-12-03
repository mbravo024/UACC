<script setup lang="ts">
import { ref, computed, onMounted, watch } from "vue";
import { useRouter } from "vue-router";
import api from "@/services/api";
import {
  CLASIFICACIONES,
  SUBCLASIFICACIONES_POR_CLASIFICACION,
  TIPOS_CENTRO,
  obtenerEtiquetaClasificacion,
} from "@/constants/centros";

interface Centro {
  id: number;
  nombre: string;
  clasificacion: string;
  subclasificacion: string;
  caracteristicasServicio?: string;
  direccion: string;
  zonaCentral?: string;
  ciudadDistrito?: string;
  municipio: string;
  telefono?: string;
  directorResponsable: string;
  categoria?: string;
  tipo: string;
  tipoPoblacion?: string;
  capacidad: number;
  numeroResidentes: number;
  horarioAtencion?: string;
  cobroMensual?: number | null;
  ubicacionGeografica?: string;
  activo: boolean;
  estadoNotificacionActual?: {
    diasTranscurridos: number;
    alerta: string;
  } | null;
}

const router = useRouter();
const centros = ref<Centro[]>([]);
const busqueda = ref("");
const cargando = ref(true);
const cargandoId = ref<number | null>(null);
const errorMsg = ref("");

// Estado del modal de formulario
const mostrarModal = ref(false);
const editandoId = ref<number | null>(null);
const guardando = ref(false);

const formInicial = () => ({
  nombre: "",
  clasificacion: "CENTRO_INFANTIL",
  subclasificacion: "LACTANTES_0_A_2_ANOS",
  caracteristicasServicio: "",
  direccion: "",
  zonaCentral: "",
  ciudadDistrito: "",
  municipio: "",
  telefono: "",
  directorResponsable: "",
  categoria: "",
  tipo: "PRIVADO",
  tipoPoblacion: "",
  capacidad: 0,
  numeroResidentes: 0,
  horarioAtencion: "",
  cobroMensual: 0,
  ubicacionGeografica: "",
});

const form = ref(formInicial());

// Subclasificaciones dinámicas según la clasificación elegida
const subclasificacionesDisponibles = computed(
  () => SUBCLASIFICACIONES_POR_CLASIFICACION[form.value.clasificacion] || [],
);

watch(
  () => form.value.clasificacion,
  (nuevaClasificacion) => {
    const opciones =
      SUBCLASIFICACIONES_POR_CLASIFICACION[nuevaClasificacion] || [];
    if (!opciones.some((o) => o.value === form.value.subclasificacion)) {
      form.value.subclasificacion = opciones[0]?.value ?? "";
    }
  },
);
const mostrarInactivos = ref(true);
const centrosFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase();

  return centros.value.filter((c) => {
    if (!mostrarInactivos.value && c.activo === false) {
      return false;
    }

    if (!q) return true;

    return (
      c.nombre.toLowerCase().includes(q) ||
      c.municipio.toLowerCase().includes(q) ||
      c.directorResponsable.toLowerCase().includes(q)
    );
  });
});

async function cargarCentros() {
  cargando.value = true;
  errorMsg.value = "";
  try {
    const { data } = await api.get("/centros");
    centros.value = data;
  } catch (err: any) {
    errorMsg.value =
      err.response?.data?.message || "Error al cargar los centros";
  } finally {
    cargando.value = false;
  }
}

function abrirNuevo() {
  editandoId.value = null;
  form.value = formInicial();
  mostrarModal.value = true;
}

function abrirEditar(centro: Centro) {
  editandoId.value = centro.id;
  form.value = {
    nombre: centro.nombre,
    clasificacion: centro.clasificacion,
    subclasificacion: centro.subclasificacion,
    caracteristicasServicio: centro.caracteristicasServicio ?? "",
    direccion: centro.direccion,
    zonaCentral: centro.zonaCentral ?? "",
    ciudadDistrito: centro.ciudadDistrito ?? "",
    municipio: centro.municipio,
    telefono: centro.telefono ?? "",
    directorResponsable: centro.directorResponsable,
    categoria: centro.categoria ?? "",
    tipo: centro.tipo,
    tipoPoblacion: centro.tipoPoblacion ?? "",
    capacidad: centro.capacidad ?? 0,
    numeroResidentes: centro.numeroResidentes ?? 0,
    horarioAtencion: centro.horarioAtencion ?? "",
    cobroMensual: Number(centro.cobroMensual ?? 0),
    ubicacionGeografica: centro.ubicacionGeografica ?? "",
  };
  mostrarModal.value = true;
}

async function guardarCentro() {
  guardando.value = true;
  errorMsg.value = "";
  try {
    const payload = {
      ...form.value,
      capacidad: Number(form.value.capacidad),
      numeroResidentes: Number(form.value.numeroResidentes),
      cobroMensual: Number(form.value.cobroMensual),
    };

    if (editandoId.value) {
      await api.patch(`/centros/${editandoId.value}`, payload);
    } else {
      await api.post("/centros", payload);
    }

    mostrarModal.value = false;
    await cargarCentros();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg)
      ? msg.join(", ")
      : msg || "Error al guardar";
  } finally {
    guardando.value = false;
  }
}

async function desactivarCentro(centro: Centro) {
  if (!confirm(`¿Desea desactivar el centro "${centro.nombre}"?`)) return;
  try {
    await api.delete(`/centros/${centro.id}`);
    await cargarCentros();
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || "Error al desactivar";
  }
}

function verDetalle(id: number) {
  router.push(`/centros/${id}`);
}

onMounted(cargarCentros);

function mostrarAviso(mensaje: string) {
  errorMsg.value = mensaje;
}


async function cambiarEstadoCentro(centro: { id: number; nombre: string; activo?: boolean }, nuevoEstado: boolean) {
  const accionTexto = nuevoEstado ? 'activar' : 'desactivar';
  const confirmado = window.confirm(
    `¿Seguro que deseas ${accionTexto} el centro "${centro.nombre}"?`
  );
  if (!confirmado) return;

  cargandoId.value = centro.id;
  try {
    const endpoint = nuevoEstado ? 'activar' : 'desactivar';
    await api.patch(`/centros/${centro.id}/${endpoint}`);
    centro.activo = nuevoEstado;
    // Opcional: si tienes una función para recargar la lista desde el backend, llámala aquí:
    // await cargarCentros();
  } catch (error) {
    console.error(`Error al ${accionTexto} el centro:`, error);
  } finally {
    cargandoId.value = null;
  }
}
</script>

<template>
  <div>
    <!-- Ventanita flotante por encima de cualquier modal -->
    <div v-if="errorMsg" class="toast-error" role="alert">
      <div class="toast-content">
        <strong>Aviso</strong>
        <p>{{ errorMsg }}</p>
      </div>
      <button type="button" class="toast-close" @click="errorMsg = ''">
        ✕
      </button>
    </div>

    <div class="header">
      <h1>Control de Centros</h1>
      <button class="btn-primary" @click="abrirNuevo">+ Nuevo Centro</button>
    </div>

    <div class="toolbar">
      <input
        v-model="busqueda"
        type="text"
        class="search-input"
        placeholder="Buscar por nombre, municipio o director..."
      />
    </div>

    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    <p v-if="cargando">Cargando centros...</p>

    <div v-else class="panel">
      <p v-if="centrosFiltrados.length === 0" class="empty">
        No se encontraron centros registrados.
      </p>
      <table v-else>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Clasificación</th>
            <th>Municipio</th>
            <th>Tipo</th>
            <th>Director</th>
            <th>Estado Notificación</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="c in centrosFiltrados"
            :key="c.id"
            :class="{ inactivo: !c.activo }"
          >
            <td>
              <strong>{{ c.nombre }}</strong>
              <span v-if="!c.activo" class="tag-inactivo">Inactivo</span>
            </td>
            <td>{{ obtenerEtiquetaClasificacion(c.clasificacion) }}</td>
            <td>{{ c.municipio }}</td>
            <td>{{ c.tipo }}</td>
            <td>{{ c.directorResponsable }}</td>
            <td>
              <span v-if="c.estadoNotificacionActual" class="badge-info">
                {{ c.estadoNotificacionActual.alerta }}
              </span>
              <span v-else class="text-muted">Sin notificaciones</span>
            </td>

           <td class="actions">
          <button class="btn-sm btn-view" @click="verDetalle(c.id)">
               Detalle
              </button>
          <button class="btn-sm btn-edit" @click="abrirEditar(c)">
              Editar
              </button>
        <button
                v-if="c.activo"
                class="btn-sm btn-delete"
                @click="desactivarCentro(c)"
                                 >
                       Desactivar
              </button>
        <button
            v-else
                class="btn-sm btn-view"
             :disabled="cargandoId === c.id"
             @click="cambiarEstadoCentro(c, true)"
                                      >
              Activar
           </button>
           </td>   
            </tr>
        </tbody>
      </table>
    </div>

    <!-- Modal Crear / Editar -->
    <div v-if="mostrarModal" class="modal-backdrop">
      <div class="modal">
        <h2>{{ editandoId ? "Editar Centro" : "Registrar Nuevo Centro" }}</h2>
        <form @submit.prevent="guardarCentro" class="form-grid">
          <div class="field full">
            <label>Nombre del Centro *</label>
            <input v-model="form.nombre" required />
          </div>

          <div class="field">
            <label>Clasificación *</label>
            <select v-model="form.clasificacion" required>
              <option
                v-for="c in CLASIFICACIONES"
                :key="c.value"
                :value="c.value"
              >
                {{ c.label }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>Subclasificación *</label>
            <select v-model="form.subclasificacion" required>
              <option
                v-for="s in subclasificacionesDisponibles"
                :key="s.value"
                :value="s.value"
              >
                {{ s.label }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>Tipo *</label>
            <select v-model="form.tipo" required>
              <option v-for="t in TIPOS_CENTRO" :key="t.value" :value="t.value">
                {{ t.label }}
              </option>
            </select>
          </div>

          <div class="field">
            <label>Director Responsable *</label>
            <input v-model="form.directorResponsable" required />
          </div>

          <div class="field">
            <label>Dirección *</label>
            <input v-model="form.direccion" required />
          </div>

          <div class="field">
            <label>Municipio *</label>
            <input v-model="form.municipio" required />
          </div>

          <div class="field">
            <label>Zona / Central</label>
            <input v-model="form.zonaCentral" />
          </div>

          <div class="field">
            <label>Teléfono</label>
            <input v-model="form.telefono" />
          </div>

          <div class="field">
            <label>Capacidad</label>
            <input v-model.number="form.capacidad" type="number" min="0" />
          </div>

          <div class="field">
            <label>Número de Residentes</label>
            <input
              v-model.number="form.numeroResidentes"
              type="number"
              min="0"
            />
          </div>

          <div class="field">
            <label>Cobro Mensual (Bs.)</label>
            <input
              v-model.number="form.cobroMensual"
              type="number"
              step="0.01"
              min="0"
            />
          </div>

          <div class="field">
            <label>Horario de Atención</label>
            <input
              v-model="form.horarioAtencion"
              placeholder="Ej. 08:00 a 18:00"
            />
          </div>

          <div class="field">
            <label>Categoría</label>
            <input v-model="form.categoria" placeholder="Ej. Categoría A" />
          </div>

          <div class="field">
            <label>Ubicación Geográfica</label>
            <input
              v-model="form.ubicacionGeografica"
              placeholder="Ej. -16.4897, -68.1193 o enlace de Maps"
            />
          </div>

          <div class="field full">
            <label>Características del Servicio</label>
            <textarea
              v-model="form.caracteristicasServicio"
              rows="2"
            ></textarea>
          </div>

          <div class="modal-actions full">
            <button
              type="button"
              class="btn-secondary"
              @click="mostrarModal = false"
            >
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardando">
              {{ guardando ? "Guardando..." : "Guardar" }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1rem;
}
h1 {
  margin: 0;
  color: #1e293b;
}
.toolbar {
  margin-bottom: 1rem;
}
.search-input {
  width: 100%;
  max-width: 420px;
  padding: 0.6rem 0.85rem;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  font-size: 0.95rem;
}
.panel {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  overflow-x: auto;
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
.tag-inactivo {
  margin-left: 0.4rem;
  font-size: 0.7rem;
  background: #e2e8f0;
  color: #475569;
  padding: 0.1rem 0.4rem;
  border-radius: 4px;
}
.badge-info {
  font-size: 0.75rem;
  background: #eff6ff;
  color: #1d4ed8;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-weight: 600;
}
.text-muted {
  color: #94a3b8;
  font-size: 0.8rem;
}
.actions {
  display: flex;
  gap: 0.35rem;
}
.btn-primary {
  background: #2563eb;
  color: white;
  border: none;
  padding: 0.6rem 1.1rem;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 600;
}
.btn-secondary {
  background: #e2e8f0;
  color: #1e293b;
  border: none;
  padding: 0.6rem 1.1rem;
  border-radius: 6px;
  cursor: pointer;
}
.btn-sm {
  padding: 0.3rem 0.55rem;
  border: none;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
}
.btn-view {
  background: #0f766e;
  color: white;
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
  max-width: 720px;
  max-height: 90vh;
  overflow-y: auto;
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
.empty {
  color: #64748b;
}
.toast-error {
  position: fixed;
  top: 1.25rem;
  right: 1.25rem;
  z-index: 9999;
  background: #fef2f2;
  color: #991b1b;
  border: 1px solid #fca5a5;
  border-left: 5px solid #dc2626;
  border-radius: 8px;
  padding: 0.9rem 1rem;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.2);
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  max-width: 420px;
}
.toast-content strong {
  display: block;
  font-size: 0.85rem;
  margin-bottom: 0.2rem;
}
.toast-content p {
  margin: 0;
  font-size: 0.9rem;
  line-height: 1.35;
}
.toast-close {
  background: transparent;
  border: none;
  color: #991b1b;
  font-size: 1rem;
  font-weight: bold;
  cursor: pointer;
  padding: 0 0.2rem;
}
.table-responsive {
  width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

table {
  width: 100%;
  min-width: 680px;
  border-collapse: collapse;
}
.toolbar {
  display: flex;
  gap: 12px;
  align-items: center;
  flex-wrap: wrap;
}

.search-input {
  flex: 1 1 240px;
  min-width: 0;
}

.actions {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .header {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .btn-sm {
    padding: 8px 10px;
    font-size: 0.85rem;
  }
}
</style>
