import { createRouter, createWebHistory } from 'vue-router';
import LoginView from '@/views/LoginView.vue';
import MainLayout from '@/layouts/MainLayout.vue';
import DashboardView from '@/views/DashboardView.vue';
import CentrosView from '@/views/CentrosView.vue';
import UsuariosView from '@/views/UsuariosView.vue';
import CentroDetalleView from '@/views/CentroDetalleView.vue';

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/login', name: 'login', component: LoginView },
    {
      path: '/',
      component: MainLayout,
      meta: { requiereAuth: true },
      children: [
        { path: '', name: 'dashboard', component: DashboardView },
        { path: 'centros', name: 'centros', component: CentrosView },
        { path: 'usuarios', name: 'usuarios', component: UsuariosView },
        { path: '', name: 'dashboard', component: DashboardView },
        { path: 'centros', name: 'centros', component: CentrosView },
        { path: 'centros/:id', name: 'centro-detalle', component: CentroDetalleView },
        { path: 'usuarios', name: 'usuarios', component: UsuariosView },
      ],
    },
  ],
});

router.beforeEach((to) => {
  const token = localStorage.getItem('token');
  if (to.meta.requiereAuth && !token) {
    return '/login';
  }
  if (to.path === '/login' && token) {
    return '/';
  }
});

export default router;