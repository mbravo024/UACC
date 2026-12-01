<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '@/services/api';
import { useAuthStore } from '@/stores/auth';
import { obtenerEtiquetaClasificacion } from '@/constants/centros';

interface Notificacion {
  id: number;
  tipoNotificacion: 'ACREDITACION' | 'RENOVACION';
  numero: number;
  fechaEntrega: string;
  asunto: string;
  detalle?: string;
  respondio: boolean;
  fechaRespuesta?: string | null;
  diasTranscurridos: number;
  nombreTecnico: string;
  alerta: string;
}

interface Resolucion {
  id: number;
  nroResolucion: string;
  fechaEmision: string;
  tipoResolucion: string;
  tiempoDuracion: number;
  fechaRenovacion?: string | null;
}

interface Recurso {
  id: number;
  materiales?: string;
  infraestructura?: string;
  personal?: string;
}

interface KardexCarpeta {
  id: number;
  nroCarpeta: string;
  descripcion?: string;
  numRotulo?: string;
  nroFojas?: number;
  ubicacion?: string;
  registradoPor: string;
  fechaIngreso?: string;
}

interface CentroDetalle {
  id: number;
  nombre: string;
  clasificacion: string;
  municipio: string;
  direccion: string;
  directorResponsable: string;
  tipo: string;
  notificaciones: Notificacion[];
  resoluciones: Resolucion[];
  recursos: Recurso[];
  kardexCarpetas: KardexCarpeta[];
}

const route = useRoute();
const router = useRouter();
const authStore = useAuthStore();

const centroId = Number(route.params.id);
const centro = ref<CentroDetalle | null>(null);
const cargando = ref(true);
const errorMsg = ref('');
const tabActiva = ref<'notificaciones' | 'resoluciones' | 'recursos' | 'kardex'>('notificaciones');

// ==================== NOTIFICACIONES ====================
const mostrarModalNotif = ref(false);
const guardandoNotif = ref(false);
const editandoNotifId = ref<number | null>(null);

const formNotifInicial = () => ({
  tipoNotificacion: 'ACREDITACION',
  numero: 1,
  fechaEntrega: new Date().toISOString().slice(0, 10),
  asunto: '',
  detalle: '',
  nombreTecnico: authStore.usuario?.nombre || '',
});

const formNotif = ref(formNotifInicial());
const esTipoInformativo = computed(() =>
  ['SEGUIMIENTO', 'SUPERVISION'].includes(formNotif.value.tipoNotificacion)
);

watch(
  () => formNotif.value.tipoNotificacion,
  (nuevoTipo) => {
    if (['SEGUIMIENTO', 'SUPERVISION'].includes(nuevoTipo)) {
      formNotif.value.numero = 1;
    }
  }
);

// ==================== RESOLUCIONES ====================
const mostrarModalRes = ref(false);
const guardandoRes = ref(false);
const editandoResId = ref<number | null>(null);

const formResInicial = () => ({
  nroResolucion: '',
  fechaEmision: new Date().toISOString().slice(0, 10),
  tipoResolucion: 'RESOLUCION_ACREDITACION',
  tiempoDuracion: 2,
});

const formRes = ref(formResInicial());

// ==================== RECURSOS ====================
const mostrarModalRec = ref(false);
const guardandoRec = ref(false);
const editandoRecId = ref<number | null>(null);

const formRecInicial = () => ({
  materiales: '',
  infraestructura: '',
  personal: '',
});

const formRec = ref(formRecInicial());

// ==================== KARDEX CARPETAS ====================
const mostrarModalKardex = ref(false);
const guardandoKardex = ref(false);
const editandoKardexId = ref<number | null>(null);

const formKardexInicial = () => ({
  nroCarpeta: '',
  descripcion: '',
  numRotulo: '',
  nroFojas: 0,
  ubicacion: '',
  registradoPor: authStore.usuario?.nombre || '',
});

const formKardex = ref(formKardexInicial());

async function cargarDetalle() {
  cargando.value = true;
  errorMsg.value = '';
  try {
    const { data } = await api.get(`/centros/${centroId}`);
    centro.value = data;
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al cargar el detalle del centro';
  } finally {
    cargando.value = false;
  }
}

// --- Acciones Notificaciones ---
function abrirNuevaNotificacion() {
  editandoNotifId.value = null;
  formNotif.value = formNotifInicial();
  const total = centro.value?.notificaciones.length ?? 0;
  formNotif.value.numero = Math.min(total + 1, 3);
  mostrarModalNotif.value = true;
}

function abrirEditarNotificacion(n: Notificacion) {
  editandoNotifId.value = n.id;
  formNotif.value = {
    tipoNotificacion: n.tipoNotificacion,
    numero: n.numero,
    fechaEntrega: new Date(n.fechaEntrega).toISOString().slice(0, 10),
    asunto: n.asunto,
    detalle: n.detalle ?? '',
    nombreTecnico: n.nombreTecnico,
  };
  mostrarModalNotif.value = true;
}

async function guardarNotificacion() {
  guardandoNotif.value = true;
  errorMsg.value = '';
  try {
    const payload = {
      ...formNotif.value,
      numero: Number(formNotif.value.numero),
      fechaEntrega: new Date(`${formNotif.value.fechaEntrega}T12:00:00Z`).toISOString(),
    };

    if (editandoNotifId.value) {
      await api.patch(`/centros/notificaciones/${editandoNotifId.value}`, payload);
    } else {
      await api.post(`/centros/${centroId}/notificaciones`, payload);
    }

    mostrarModalNotif.value = false;
    await cargarDetalle();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar notificación';
  } finally {
    guardandoNotif.value = false;
  }
}

async function marcarRespondida(notif: Notificacion) {
  errorMsg.value = '';
  if (!confirm(`¿Confirmar que el centro respondió a la ${notif.numero}ª notificación?`)) return;
  try {
    await api.patch(`/centros/notificaciones/${notif.id}/responder`);
    await cargarDetalle();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg)
      ? msg.join(', ')
      : msg || err.message || 'Error al actualizar notificación';
  }
}


// --- Acciones Resoluciones ---
function abrirNuevaResolucion() {
  editandoResId.value = null;
  formRes.value = formResInicial();
  mostrarModalRes.value = true;
}

function abrirEditarResolucion(r: Resolucion) {
  editandoResId.value = r.id;
  formRes.value = {
    nroResolucion: r.nroResolucion,
    fechaEmision: new Date(r.fechaEmision).toISOString().slice(0, 10),
    tipoResolucion: r.tipoResolucion,
    tiempoDuracion: r.tiempoDuracion || 2,
  };
  mostrarModalRes.value = true;
}

async function guardarResolucion() {
  guardandoRes.value = true;
  errorMsg.value = '';
  try {
    const payload = {
      nroResolucion: formRes.value.nroResolucion,
      fechaEmision: formRes.value.fechaEmision,
      tipoResolucion: formRes.value.tipoResolucion,
      tiempoDuracion: Number(formRes.value.tiempoDuracion),
    };

    if (editandoResId.value) {
      await api.patch(`/centros/resoluciones/${editandoResId.value}`, payload);
    } else {
      await api.post(`/centros/${centroId}/resoluciones`, payload);
    }

    mostrarModalRes.value = false;
    await cargarDetalle();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar resolución';
  } finally {
    guardandoRes.value = false;
  }
}

function formatearFecha(fecha?: string | null) {
  if (!fecha) return '-';
  return new Date(fecha).toLocaleDateString('es-BO', { timeZone: 'UTC' });
}

function calcularVencimiento(fechaEmision: string, anios = 2) {
  const fecha = new Date(fechaEmision);
  fecha.setUTCFullYear(fecha.getUTCFullYear() + (anios || 2));
  return fecha.toLocaleDateString('es-BO', { timeZone: 'UTC' });
}


// --- Acciones Recursos ---
function abrirNuevoRecurso() {
  editandoRecId.value = null;
  formRec.value = formRecInicial();
  mostrarModalRec.value = true;
}

function abrirEditarRecurso(recurso: Recurso) {
  editandoRecId.value = recurso.id;
  formRec.value = {
    materiales: recurso.materiales ?? '',
    infraestructura: recurso.infraestructura ?? '',
    personal: recurso.personal ?? '',
  };
  mostrarModalRec.value = true;
}

async function guardarRecurso() {
  guardandoRec.value = true;
  errorMsg.value = '';
  try {
    if (editandoRecId.value) {
      await api.patch(`/centros/recursos/${editandoRecId.value}`, formRec.value);
    } else {
      await api.post(`/centros/${centroId}/recursos`, formRec.value);
    }
    mostrarModalRec.value = false;
    await cargarDetalle();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar recurso';
  } finally {
    guardandoRec.value = false;
  }
}

async function eliminarRecurso(recurso: Recurso) {
  if (!confirm('¿Desea eliminar este registro de recursos?')) return;
  try {
    await api.delete(`/centros/recursos/${recurso.id}`);
    await cargarDetalle();
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al eliminar recurso';
  }
}

// --- Acciones Kardex ---
function abrirNuevoKardex() {
  editandoKardexId.value = null;
  formKardex.value = formKardexInicial();
  mostrarModalKardex.value = true;
}

function abrirEditarKardex(carpeta: KardexCarpeta) {
  editandoKardexId.value = carpeta.id;
  formKardex.value = {
    nroCarpeta: carpeta.nroCarpeta,
    descripcion: carpeta.descripcion ?? '',
    numRotulo: carpeta.numRotulo ?? '',
    nroFojas: carpeta.nroFojas ?? 0,
    ubicacion: carpeta.ubicacion ?? '',
    registradoPor: carpeta.registradoPor,
  };
  mostrarModalKardex.value = true;
}

async function guardarKardex() {
  guardandoKardex.value = true;
  errorMsg.value = '';
  try {
    const payload = {
      ...formKardex.value,
      nroFojas: Number(formKardex.value.nroFojas),
    };

    if (editandoKardexId.value) {
      await api.patch(`/centros/kardex-carpetas/${editandoKardexId.value}`, payload);
    } else {
      await api.post(`/centros/${centroId}/kardex-carpetas`, payload);
    }

    mostrarModalKardex.value = false;
    await cargarDetalle();
  } catch (err: any) {
    const msg = err.response?.data?.message;
    errorMsg.value = Array.isArray(msg) ? msg.join(', ') : msg || 'Error al guardar carpeta';
  } finally {
    guardandoKardex.value = false;
  }
}

async function eliminarKardex(carpeta: KardexCarpeta) {
  if (!confirm(`¿Eliminar la carpeta "${carpeta.nroCarpeta}" del Kardex?`)) return;
  try {
    await api.delete(`/centros/kardex-carpetas/${carpeta.id}`);
    await cargarDetalle();
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al eliminar carpeta';
  }
}

// --- Utilidades ---


function etiquetaNumero(num: number) {
  if (num === 1) return '1ª (20 días hábiles)';
  if (num === 2) return '2ª (10 días hábiles)';
  return '3ª (48 horas)';
}

function claseAlerta(alerta: string) {
  if (!alerta) return 'badge-info';
  if (alerta === 'NO RESPONDIDA') return 'badge-neutral';
  if (alerta.includes('RESPONDIDA')) return 'badge-success';
  if (alerta.includes('CIERRE TEMPORAL') || alerta.includes('VENCIDA')) return 'badge-danger';
  if (alerta.includes('POR_VENCER')) return 'badge-warning';
  return 'badge-info';
}

onMounted(cargarDetalle);
//------para crear las notificaciones------
const descargandoDocxId = ref<number | null>(null);

async function descargarNotificacionWord(notificacionId: number) {
  if (!centro.value?.id) return;
  descargandoDocxId.value = notificacionId;

  try {
    const response = await api.get(
      `/centros/${centro.value.id}/notificaciones/${notificacionId}/docx`,
      { responseType: 'blob' },
    );

    const blob = new Blob([response.data], {
      type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    });

    const disposition = response.headers['content-disposition'] as string | undefined;
    const match = disposition?.match(/filename="?([^"]+)"?/i);
    const nombreArchivo = match?.[1] ?? `notificacion_${notificacionId}.docx`;

    const url = window.URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    window.URL.revokeObjectURL(url);
  } catch (error) {
    console.error('Error al descargar el documento .docx:', error);
    alert('No se pudo generar el documento Word. Verifica que exista la plantilla en templates/.');
  } finally {
    descargandoDocxId.value = null;
  }
}
</script>

<template>
  <div>
    <button class="btn-back" @click="router.push('/centros')">← Volver a Centros</button>

    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    <p v-if="cargando">Cargando información del centro...</p>

    <template v-else-if="centro">
      <div class="centro-header">
        <div>
          <h1>{{ centro.nombre }}</h1>
          <p class="meta">
            {{ obtenerEtiquetaClasificacion(centro.clasificacion) }} · {{ centro.tipo }} ·
            {{ centro.municipio }} ({{ centro.direccion }})
          </p>
          <p class="meta">
            Director responsable: <strong>{{ centro.directorResponsable }}</strong>
          </p>
        </div>
      </div>

      <div class="tabs">
        <button
          :class="['tab', { active: tabActiva === 'notificaciones' }]"
          @click="tabActiva = 'notificaciones'"
        >
          Notificaciones ({{ centro.notificaciones.length }})
        </button>
        <button
          :class="['tab', { active: tabActiva === 'resoluciones' }]"
          @click="tabActiva = 'resoluciones'"
        >
          Resoluciones ({{ centro.resoluciones.length }})
        </button>
        <button
          :class="['tab', { active: tabActiva === 'recursos' }]"
          @click="tabActiva = 'recursos'"
        >
          Recursos ({{ centro.recursos.length }})
        </button>
        <button
          :class="['tab', { active: tabActiva === 'kardex' }]"
          @click="tabActiva = 'kardex'"
        >
          Kardex Carpetas ({{ centro.kardexCarpetas.length }})
        </button>
      </div>

      <!-- PESTAÑA 1: NOTIFICACIONES -->
      <section v-if="tabActiva === 'notificaciones'" class="panel">
        <div class="panel-header">
          <h2>Historial de Notificaciones</h2>
          <button class="btn-primary" @click="abrirNuevaNotificacion">
            + Registrar Notificación
          </button>
        </div>

        <p v-if="centro.notificaciones.length === 0" class="empty">
          Este centro aún no tiene notificaciones registradas.
        </p>

        <table v-else>
          <thead>
            <tr>
              <th>Nro. / Plazo</th>
              <th>Tipo</th>
              <th>Fecha Entrega</th>
              <th>Asunto</th>
              <th>Técnico</th>
              <th>Días Transc.</th>
              <th>Estado / Alerta</th>
              <th>Acción</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="n in centro.notificaciones" :key="n.id">
              <td>
               <strong v-if="['SEGUIMIENTO', 'SUPERVISION'].includes(n.tipoNotificacion)">
                 Control
                </strong>
                <strong v-else>
                  {{ etiquetaNumero(n.numero) }}
                </strong>
              </td>
              <td>{{ n.tipoNotificacion }}</td>
              <td>{{ n.tipoNotificacion }}</td>
              <td>{{ formatearFecha(n.fechaEntrega) }}</td>
              <td>
                <div>{{ n.asunto }}</div>
                <small v-if="n.detalle" class="text-muted">{{ n.detalle }}</small>
              </td>
              <td>{{ n.nombreTecnico }}</td>
              <td>{{ n.diasTranscurridos }}</td>
              <td>
                <span :class="['badge', claseAlerta(n.alerta)]">{{ n.alerta }}</span>
                <div v-if="n.respondio && n.fechaRespuesta" class="text-muted">
                  Resp: {{ formatearFecha(n.fechaRespuesta) }}
                </div>
              </td>
              <td class="actions">
             <template v-if="!n.respondio">
               <button class="btn-sm btn-edit" @click="abrirEditarNotificacion(n)">
                 Editar
               </button>
               <button class="btn-sm btn-success" @click="marcarRespondida(n)">
                 Respondida
               </button>
             </template>
             <span v-else class="text-muted">Cumplida</span>
           </td>
            <td>
               <button
              type="button"
              :disabled="descargandoDocxId === n.id"
             @click="descargarNotificacionWord(n.id)">
           {{ descargandoDocxId === n.id ? 'Generando...' : 'Imprimir' }}
             </button>
             </td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- PESTAÑA 2: RESOLUCIONES -->
      <section v-else-if="tabActiva === 'resoluciones'" class="panel">
        <div class="panel-header">
          <h2>Resoluciones Administrativas</h2>
          <button class="btn-primary" @click="abrirNuevaResolucion">
            + Registrar Resolución
          </button>
        </div>

        <p v-if="centro.resoluciones.length === 0" class="empty">
          Este centro aún no tiene resoluciones registradas.
        </p>

        <table v-else>
          <thead>
            <tr>
              <th>Nro. Resolución</th>
              <th>Tipo</th>
              <th>Fecha Emisión</th>
              <th>Duración</th>
              <th>Fecha Renovación / Venc.</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in centro.resoluciones" :key="r.id">
              <td><strong>{{ r.nroResolucion }}</strong></td>
              <td>{{ r.tipoResolucion }}</td>
              <td>{{ formatearFecha(r.fechaEmision) }}</td>
              <td>{{ r.tiempoDuracion || 2 }} años</td>
              <td>{{ calcularVencimiento(r.fechaEmision, r.tiempoDuracion) }}</td>
              <td class="actions">
             <button class="btn-sm btn-edit" @click="abrirEditarResolucion(r)">
               Editar</button></td>
             </tr>
          </tbody>
        </table>
      </section>

      <!-- PESTAÑA 3: RECURSOS -->
      <section v-else-if="tabActiva === 'recursos'" class="panel">
        <div class="panel-header">
          <h2>Recursos del Centro</h2>
          <button class="btn-primary" @click="abrirNuevoRecurso">
            + Registrar Recursos
          </button>
        </div>

        <p v-if="centro.recursos.length === 0" class="empty">
          No hay registros de recursos para este centro.
        </p>

        <table v-else>
          <thead>
            <tr>
              <th>Materiales</th>
              <th>Infraestructura</th>
              <th>Personal</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rec in centro.recursos" :key="rec.id">
              <td>{{ rec.materiales || '-' }}</td>
              <td>{{ rec.infraestructura || '-' }}</td>
              <td>{{ rec.personal || '-' }}</td>
              <td class="actions">
                <button class="btn-sm btn-edit" @click="abrirEditarRecurso(rec)">Editar</button>
                <button class="btn-sm btn-delete" @click="eliminarRecurso(rec)">Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- PESTAÑA 4: KARDEX CARPETAS -->
      <section v-else class="panel">
        <div class="panel-header">
          <h2>Kardex de Carpetas Físicas</h2>
          <button class="btn-primary" @click="abrirNuevoKardex">
            + Archivar Carpeta
          </button>
        </div>

        <p v-if="centro.kardexCarpetas.length === 0" class="empty">
          No hay carpetas archivadas para este centro.
        </p>

        <table v-else>
          <thead>
            <tr>
              <th>Nro. Carpeta</th>
              <th>Rótulo</th>
              <th>Fojas</th>
              <th>Ubicación Física</th>
              <th>Descripción</th>
              <th>Registrado Por</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="k in centro.kardexCarpetas" :key="k.id">
              <td><strong>{{ k.nroCarpeta }}</strong></td>
              <td>{{ k.numRotulo || '-' }}</td>
              <td>{{ k.nroFojas ?? 0 }}</td>
              <td>{{ k.ubicacion || '-' }}</td>
              <td>{{ k.descripcion || '-' }}</td>
              <td>{{ k.registradoPor }}</td>
              <td class="actions">
                <button class="btn-sm btn-edit" @click="abrirEditarKardex(k)">Editar</button>
                <button class="btn-sm btn-delete" @click="eliminarKardex(k)">Eliminar</button>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>

    <!-- Modal Notificación -->
    <div v-if="mostrarModalNotif" class="modal-backdrop">
      <div class="modal">
        <h2>{{ editandoNotifId ? 'Editar Notificación' : 'Registrar Notificación' }}</h2>
        <form @submit.prevent="guardarNotificacion" class="form-grid">
          <div class="field">
            <label>Tipo de Notificación *</label>
            <select v-model="formNotif.tipoNotificacion" required>
              <option value="ACREDITACION">Acreditación</option>
              <option value="RENOVACION">Renovación</option>
              <option value="SEGUIMIENTO">Seguimiento (Control 2 años)</option>
              <option value="SUPERVISION">Supervisión</option>
            </select>
          </div>

          <div class="field" v-if="!esTipoInformativo">
            <label>Número de Notificación *</label>
            <select v-model.number="formNotif.numero" required>
              <option :value="1">1ª Notificación (20 días hábiles)</option>
              <option :value="2">2ª Notificación (10 días hábiles)</option>
              <option :value="3">3ª Notificación (48 horas)</option>
            </select>
          </div>

          <div class="field">
            <label>Fecha de Entrega *</label>
            <input v-model="formNotif.fechaEntrega" type="date" required />
          </div>

          <div class="field">
            <label>Técnico Notificador *</label>
            <input v-model="formNotif.nombreTecnico" required />
          </div>

          <div class="field full">
            <label>Asunto *</label>
            <input v-model="formNotif.asunto" required />
          </div>

          <div class="field full">
            <label>Detalle / Observaciones</label>
            <textarea v-model="formNotif.detalle" rows="3"></textarea>
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalNotif = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoNotif">
              {{ guardandoNotif ? 'Guardando...' : 'Guardar Notificación' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Resolución -->
    <div v-if="mostrarModalRes" class="modal-backdrop">
      <div class="modal">
        <h2>
       {{ editandoResId ? 'Editar Resolución Administrativa' : 'Registrar Resolución Administrativa' }}
     </h2>
        <form @submit.prevent="guardarResolucion" class="form-grid">
          <div class="field">
            <label>Nro. de Resolución *</label>
            <input v-model="formRes.nroResolucion" required placeholder="Ej. RA-2026-015" />
          </div>

          <div class="field">
            <label>Fecha de Emisión *</label>
            <input v-model="formRes.fechaEmision" type="date" required />
          </div>

          <div class="field">
            <label>Tipo de Resolución *</label>
            <select v-model="formRes.tipoResolucion" required>
              <option value="RESOLUCION_ACREDITACION">Resolución de Acreditación</option>
              <option value="RESOLUCION_RENOVACION">Resolución de Renovación</option>
              <option value="RESOLUCION_CIERRE_TEMPORAL">Resolución de Cierre Temporal</option>
              <option value="RESOLUCION_CIERRE_DEFINITIVO">Resolución de Cierre Definitivo</option>
            </select>
          </div>

          <div class="field">
            <label>Duración (años) *</label>
            <input v-model.number="formRes.tiempoDuracion" type="number" min="1" max="10" required />
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalRes = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoRes">
              {{ guardandoRes ? 'Guardando...' : 'Guardar Resolución' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Recursos -->
    <div v-if="mostrarModalRec" class="modal-backdrop">
      <div class="modal">
        <h2>{{ editandoRecId ? 'Editar Recursos' : 'Registrar Recursos del Centro' }}</h2>
        <form @submit.prevent="guardarRecurso" class="form-grid">
          <div class="field full">
            <label>Materiales y Equipamiento</label>
            <textarea v-model="formRec.materiales" rows="2"></textarea>
          </div>

          <div class="field full">
            <label>Infraestructura</label>
            <textarea v-model="formRec.infraestructura" rows="2"></textarea>
          </div>

          <div class="field full">
            <label>Personal</label>
            <textarea v-model="formRec.personal" rows="2"></textarea>
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalRec = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoRec">
              {{ guardandoRec ? 'Guardando...' : 'Guardar Recursos' }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Modal Kardex -->
    <div v-if="mostrarModalKardex" class="modal-backdrop">
      <div class="modal">
        <h2>{{ editandoKardexId ? 'Editar Carpeta Kardex' : 'Archivar Nueva Carpeta' }}</h2>
        <form @submit.prevent="guardarKardex" class="form-grid">
          <div class="field">
            <label>Nro. de Carpeta *</label>
            <input v-model="formKardex.nroCarpeta" required placeholder="Ej. CARP-2026-001" />
          </div>

          <div class="field">
            <label>Número de Rótulo</label>
            <input v-model="formKardex.numRotulo" placeholder="Ej. EST-A-04" />
          </div>

          <div class="field">
            <label>Nro. de Fojas</label>
            <input v-model.number="formKardex.nroFojas" type="number" min="0" />
          </div>

          <div class="field">
            <label>Registrado Por *</label>
            <input v-model="formKardex.registradoPor" required />
          </div>

          <div class="field full">
            <label>Ubicación Física</label>
            <input v-model="formKardex.ubicacion" placeholder="Ej. Archivo Central - Estante A" />
          </div>

          <div class="field full">
            <label>Descripción</label>
            <textarea v-model="formKardex.descripcion" rows="2"></textarea>
          </div>

          <div class="modal-actions full">
            <button type="button" class="btn-secondary" @click="mostrarModalKardex = false">
              Cancelar
            </button>
            <button type="submit" class="btn-primary" :disabled="guardandoKardex">
              {{ guardandoKardex ? 'Guardando...' : 'Guardar Carpeta' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<style scoped>
.btn-back {
  background: transparent;
  border: none;
  color: #2563eb;
  font-weight: 600;
  cursor: pointer;
  padding: 0;
  margin-bottom: 1rem;
  font-size: 0.95rem;
}
.centro-header {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 1rem;
}
.centro-header h1 {
  margin: 0 0 0.35rem;
  color: #1e293b;
}
.meta {
  margin: 0.2rem 0;
  color: #475569;
  font-size: 0.9rem;
}
.tabs {
  display: flex;
  gap: 0.5rem;
  margin-bottom: 1rem;
  flex-wrap: wrap;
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
.badge {
  display: inline-block;
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.badge-success {
  background: #dcfce7;
  color: #15803d;
}
.badge-danger {
  background: #fee2e2;
  color: #b91c1c;
}
.badge-warning {
  background: #fef3c7;
  color: #b45309;
}
.badge-info {
  background: #eff6ff;
  color: #1d4ed8;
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
  padding: 0.35rem 0.65rem;
  border: none;
  border-radius: 4px;
  font-size: 0.8rem;
  cursor: pointer;
}
.btn-success {
  background: #16a34a;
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
  max-width: 600px;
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
.text-muted {
  color: #64748b;
  font-size: 0.78rem;
}
.empty {
  color: #64748b;
}
.error {
  color: #dc2626;
}
.badge-neutral {
  background: #f1f5f9;
  color: #475569;
  border: 1px solid #cbd5e1;
}
</style>