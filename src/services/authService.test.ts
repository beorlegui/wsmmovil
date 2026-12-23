import * as AuthSession from 'expo-auth-session';
import authService from './authService';

const mockGuardado = new Map<string, string>();
const mockAbrirNavegador = jest.fn();

jest.mock('expo-secure-store', () => ({
  getItemAsync: async (clave: string) => mockGuardado.get(clave) ?? null,
  setItemAsync: async (clave: string, valor: string) => void mockGuardado.set(clave, valor),
  deleteItemAsync: async (clave: string) => void mockGuardado.delete(clave),
}));
jest.mock('expo-local-authentication', () => ({}));
jest.mock('expo-auth-session', () => ({
  makeRedirectUri: () => 'workspacemanager://oauth',
  AuthRequest: jest.fn(() => ({ promptAsync: mockAbrirNavegador, codeVerifier: 'verificador' })),
}));

const crearToken = (datos: object) =>
  `e30.${Buffer.from(JSON.stringify(datos)).toString('base64url')}.firma`;

const dentroDe = (segundos: number) => Math.floor(Date.now() / 1000) + segundos;

const pedir = jest.fn();

beforeEach(() => {
  mockGuardado.clear();
  mockAbrirNavegador.mockReset();
  pedir.mockReset();
  global.fetch = pedir;
  jest.spyOn(console, 'error').mockImplementation(() => {});
});

test('sin token o con uno caducado no hay sesión', async () => {
  expect(await authService.isAuthenticated()).toBe(false);

  mockGuardado.set('access_token', crearToken({ exp: dentroDe(-10) }));
  expect(await authService.isAuthenticated()).toBe(false);
});

test('los roles salen del token', async () => {
  mockGuardado.set('access_token', crearToken({ exp: dentroDe(600), roles: ['admin'] }));

  expect(await authService.isAuthenticated()).toBe(true);
  expect(await authService.hasRole('admin')).toBe(true);
  expect(await authService.hasRole('user')).toBe(false);
});

test('el inicio de sesión cambia el código por los tokens', async () => {
  mockAbrirNavegador.mockResolvedValue({ type: 'success', params: { code: 'c1' } });
  pedir.mockResolvedValue({ ok: true, json: async () => ({ access_token: 'a1', refresh_token: 'r1' }) });

  expect(await authService.login()).toBe(true);

  expect(AuthSession.AuthRequest).toHaveBeenCalled();
  const enviado = new URLSearchParams(pedir.mock.calls[0][1].body);
  expect(enviado.get('code')).toBe('c1');
  expect(enviado.get('code_verifier')).toBe('verificador');
  expect(mockGuardado.get('refresh_token')).toBe('r1');
});

test('si se cancela el inicio de sesión no se guarda nada', async () => {
  mockAbrirNavegador.mockResolvedValue({ type: 'cancel' });

  expect(await authService.login()).toBe(false);
  expect(pedir).not.toHaveBeenCalled();
  expect(mockGuardado.size).toBe(0);
});

test('el token se renueva y al salir se borra', async () => {
  mockGuardado.set('refresh_token', 'r1');
  pedir.mockResolvedValue({ ok: true, json: async () => ({ access_token: 'a2', refresh_token: 'r2' }) });

  expect(await authService.refreshToken()).toBe(true);
  expect(await authService.getAccessToken()).toBe('a2');

  await authService.logout();
  expect(mockGuardado.size).toBe(0);
});
