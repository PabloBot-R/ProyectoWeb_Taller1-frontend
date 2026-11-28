import { Injectable, PLATFORM_ID, inject, signal } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';

export interface SesionUsuario {
    fecha: string;
    cedula: string;
    user: string;
    token: string;
    username: string;
    saludo:  string;
    telefono: string;
}

const CLAVE = 'sesion_biblioteca';

@Injectable({ providedIn: 'root' })
export class AuthStateService {
    private readonly esNavegador = isPlatformBrowser(inject(PLATFORM_ID));

    usuarioActual = signal<SesionUsuario | null>(null);
    restaurar(): void {
        if (!this.esNavegador || this.usuarioActual()?.token) return;
        try {
            const guardado = sessionStorage.getItem(CLAVE);
            if (guardado) this.usuarioActual.set(JSON.parse(guardado));
        } catch {
            sessionStorage.removeItem(CLAVE);
        }
    }

    conectar(sesion: SesionUsuario): void {
        this.usuarioActual.set(sesion);
        if (this.esNavegador) sessionStorage.setItem(CLAVE, JSON.stringify(sesion));
    }

    desconectar(): void {
        this.usuarioActual.set(null);
        if (this.esNavegador) sessionStorage.removeItem(CLAVE);
    }
}