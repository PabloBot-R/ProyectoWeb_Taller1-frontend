import { Injectable, signal } from '@angular/core';

export interface DatosConfirmacion {
    mensaje: string;
    detalle?: string;
}

@Injectable({ providedIn: 'root' })
export class ConfirmService {
    readonly abierto = signal<DatosConfirmacion | null>(null);
    private resolver: ((valor: boolean) => void) | null = null;

    confirmar(mensaje: string, detalle?: string): Promise<boolean> {
        this.resolver?.(false);   // si había otro abierto, se cancela
        this.abierto.set({ mensaje, detalle });
        return new Promise<boolean>(resolver => (this.resolver = resolver));
    }

    responder(valor: boolean): void {
        this.abierto.set(null);
        this.resolver?.(valor);
        this.resolver = null;
    }
}