import Cookies from 'js-cookie';
import type { Role } from '@/types';

export function saveAuth(token: string, role: Role, name: string) {
  Cookies.set('token', token, { expires: 0.5 }); // 12 hours
  Cookies.set('role', role, { expires: 0.5 });
  Cookies.set('name', name, { expires: 0.5 });
}

export function getRole(): Role | null {
  return (Cookies.get('role') as Role) ?? null;
}

export function getName(): string {
  return Cookies.get('name') ?? '';
}

export function isLoggedIn(): boolean {
  return !!Cookies.get('token');
}

export function logout() {
  Cookies.remove('token');
  Cookies.remove('role');
  Cookies.remove('name');
  window.location.href = '/login';
}

export function dashboardPath(role: Role): string {
  return `/dashboard/${role.toLowerCase()}`;
}
