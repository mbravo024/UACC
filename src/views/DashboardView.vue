<script setup lang="ts">
import { ref, onMounted } from 'vue';
import api from '@/services/api';

interface AlertaNotificacion {
  centroId: number;
  nombreCentro: string;
  municipio: string;
  notificacionId: number;
  numeroNotificacion: number;
  fechaEntrega: string;
  diasTranscurridos: number;
  alerta: string;
}

interface AlertaAcreditacion {
  centroId: number;
  nombreCentro: string;
  nroResolucion: string;
  fechaEmision: string;
  fechaVencimiento: string;
  fechaRenovacion?: string | null;
  diasRestantes: number;
  alerta: string;
}

const cargando = ref(true);
const errorMsg = ref('');
const alertasNotificaciones = ref<AlertaNotificacion[]>([]);
const alertasAcreditacion = ref<AlertaAcreditacion[]>([]);

async function cargarAlertas() {
  cargando.value = true;
  errorMsg.value = '';
  try {
    const { data } = await api.get('/centros/alertas');
    alertasNotificaciones.value = data.alertasNotificaciones || [];
    alertasAcreditacion.value = data.alertasAcreditacion || [];
  } catch (err: any) {
    errorMsg.value = err.response?.data?.message || 'Error al cargar alertas';
  } finally {
    cargando.value = false;
  }
}

function formatearFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString('es-BO', { timeZone: 'UTC' });
}

function claseAlerta(texto: string) {
  if (texto.includes('CIERRE TEMPORAL') || texto.includes('VENCIDA')) {
    return 'badge-danger';
  }
  return 'badge-warning';
}

onMounted(cargarAlertas);

function formatearFechaBo(fechaStr?: string | null): string {
  if (!fechaStr) return '—';
  const fecha = new Date(fechaStr);
  if (Number.isNaN(fecha.getTime())) return '—';
  return fecha.toLocaleDateString('es-BO', { timeZone: 'UTC' });
}

function calcularFechaEmision(item: Record<string, any>): string {
  const directa = item.fechaEmision ?? item.fechaResolucion ?? item.fecha_emision;
  if (directa) return formatearFechaBo(directa);

  const fechaVencimiento = item.fechaRenovacion ?? item.fechaVencimiento;
  if (!fechaVencimiento) return '—';
  const vencimiento = new Date(fechaVencimiento);
  if (Number.isNaN(vencimiento.getTime())) return '—';

  const emision = new Date(Date.UTC(
    vencimiento.getUTCFullYear() - 2,
    vencimiento.getUTCMonth(),
    vencimiento.getUTCDate()
  ));
  return emision.toLocaleDateString('es-BO', { timeZone: 'UTC' });
}

</script>

<template>
  <div>
    <div class="header">
      <h1>Tablero de Alertas</h1>
      <button class="btn-refresh" @click="cargarAlertas">Actualizar</button>
    </div>

    <p v-if="errorMsg" class="error">{{ errorMsg }}</p>
    <p v-if="cargando">Cargando alertas...</p>

    <template v-else>
      <!-- Tarjetas de resumen -->
      <div class="cards">
        <div class="card card-notif">
          <span class="card-label">Alertas de Notificaciones</span>
          <strong class="card-value">{{ alertasNotificaciones.length }}</strong>
        </div>
        <div class="card card-acred">
          <span class="card-label">Acreditaciones por Vencer / Vencidas</span>
          <strong class="card-value">{{ alertasAcreditacion.length }}</strong>
        </div>
      </div>

      <!-- Tabla 1: Notificaciones -->
      <section class="panel">
        <h2>Seguimiento de Notificaciones (Plazos Legales)</h2>
        <p v-if="alertasNotificaciones.length === 0" class="empty">
          No hay notificaciones vencidas ni próximas a vencer.
        </p>
        <table v-else>
          <thead>
            <tr>
              <th>Centro</th>
              <th>Municipio</th>
              <th>Nro. Notif.</th>
              <th>Fecha Entrega</th>
              <th>Días Transcurridos</th>
              <th>Estado / Alerta</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in alertasNotificaciones" :key="item.notificacionId">
              <td>{{ item.nombreCentro }}</td>
              <td>{{ item.municipio }}</td>
              <td>{{ item.numeroNotificacion }}ª</td>
              <td>{{ formatearFecha(item.fechaEntrega) }}</td>
              <td>{{ item.diasTranscurridos }}</td>
              <td>
                <span :class="['badge', claseAlerta(item.alerta)]">
                  {{ item.alerta }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      <!-- Tabla 2: Acreditaciones -->
      <section class="panel">
        <h2>Vigencia de Resoluciones de Acreditación (2 años)</h2>
        <p v-if="alertasAcreditacion.length === 0" class="empty">
          No hay acreditaciones vencidas ni por vencer en los próximos 60 días.
        </p>
        <table v-else>
          <thead>
            <tr>
              <th>Centro</th>
              <th>Nro. Resolución</th>
              <th>Fecha Emisión</th>
              <th>Vencimiento</th>
              <th>Días Restantes</th>
              <th>Estado / Alerta</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in alertasAcreditacion" :key="item.centroId">
              <td>{{ item.nombreCentro }}</td>
              <td>{{ item.nroResolucion }}</td>
              <td>{{ calcularFechaEmision(item) }}</td>
              <td>{{ formatearFechaBo(item.fechaRenovacion ?? item.fechaVencimiento) }}</td>
              <td>{{ item.diasRestantes }}</td>
              <td>
                <span :class="['badge', claseAlerta(item.alerta)]">
                  {{ item.alerta }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </section>
    </template>
  </div>
</template>

<style scoped>
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
}
h1 {
  margin: 0;
  color: #1e293b;
}
.btn-refresh {
  padding: 0.5rem 1rem;
  background: #2563eb;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
}
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;
  margin-bottom: 1.5rem;
}
.card {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  border-left: 5px solid #2563eb;
  display: flex;
  flex-direction: column;
}
.card-notif {
  border-left-color: #dc2626;
}
.card-acred {
  border-left-color: #d97706;
}
.card-label {
  font-size: 0.85rem;
  color: #64748b;
}
.card-value {
  font-size: 2rem;
  color: #0f172a;
  margin-top: 0.25rem;
}
.panel {
  background: white;
  padding: 1.25rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  margin-bottom: 1.5rem;
}
.panel h2 {
  margin: 0 0 1rem;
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
  padding: 0.25rem 0.6rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 600;
}
.badge-danger {
  background: #fee2e2;
  color: #b91c1c;
}
.badge-warning {
  background: #fef3c7;
  color: #b45309;
}
.empty {
  color: #64748b;
  font-size: 0.9rem;
}
.error {
  color: #dc2626;
}
</style>