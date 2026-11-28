const host = typeof window === 'undefined' ? 'localhost' : window.location.hostname;

export const API_URL = `http://${host}:8080/api`;

export const FOTO_DEFECTO = 'usuario.png';

export function fotoUrl(foto?: string | null): string {
    return foto ? `${API_URL}/fotos/${foto}` : FOTO_DEFECTO;
}