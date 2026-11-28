import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { PersonaService } from '../../core/services/persona.service';
import { AuthStateService } from '../../core/services/auth-state.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { PersonaLista } from '../../core/models/persona.model';
import { fotoUrl } from '../../core/api.config';
import { PersonaFormComponent } from './persona-form/persona-form.component';
import { AccesoModalComponent } from './acceso-modal/acceso-modal.component';
import { abrirImpresion, imprimirEn } from "../../shared/impresion";

type EstadoFiltro = 'activos' | 'bajas' | 'todos';
type TipoFiltro = '' | 'A' | 'P';

@Component({
    selector: 'app-personal',
    imports: [PersonaFormComponent, AccesoModalComponent],
    standalone: true,
    templateUrl: './personal.component.html',
    styleUrl: './personal.component.css'
})
export class PersonalComponent {
    private personas = inject(PersonaService);
    private auth = inject(AuthStateService);
    private confirm = inject(ConfirmService);

    readonly fotoUrl = fotoUrl;

    
    texto = signal('');
    tipo = signal<TipoFiltro>('');
    estado = signal<EstadoFiltro>('activos');
    pagina = signal(0);
    modalAcceso = signal<{ codper: number; tieneUsuario: boolean; nombre: string } | null>(null);

   
    filas = signal<PersonaLista[]>([]);
    totalElementos = signal(0);
    totalPaginas = signal(0);
    cargando = signal(false);
    aviso = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
        modalPersona = signal<{ codper: number | null } | null>(null);


    conectado = computed(() => this.auth.usuarioActual() !== null);

    paginasVisibles = computed(() => {
        const total = this.totalPaginas();
        const inicio = Math.max(0, Math.min(this.pagina() - 3, total - 7));
        const fin = Math.min(total, inicio + 7);
        return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
    });

    private temporizador: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        effect(() => {
            if (this.auth.usuarioActual()) {
                untracked(() => this.cargar());
            } else {
                untracked(() => this.filas.set([]));
            }
        });
    }


    cargar(): void {
        const est = this.estado();
        this.cargando.set(true);
        this.personas.listar({
            texto: this.texto(),
            tipo: this.tipo(),
            estado: est === 'activos' ? 1 : est === 'bajas' ? 0 : -1,
            pagina: this.pagina()
        }).subscribe({
            next: (p) => {
                if (p.contenido.length === 0 && p.pagina > 0) {
                    this.pagina.set(Math.max(p.totalPaginas - 1, 0));
                    this.cargar();
                    return;
                }
                this.filas.set(p.contenido);
                this.totalElementos.set(p.totalElementos);
                this.totalPaginas.set(p.totalPaginas);
                this.cargando.set(false);
            },
            error: (e: HttpErrorResponse) => {
                this.cargando.set(false);
                this.mostrarError(e, 'No se pudo cargar el listado');
            }
        });
    }


    onBuscar(valor: string): void {         
        this.texto.set(valor.trim());
        this.pagina.set(0);
        this.cargar();
    }

    onTipo(evento: Event): void {
        this.tipo.set((evento.target as HTMLSelectElement).value as TipoFiltro);
        this.pagina.set(0);
        this.cargar();
    }

    onEstado(valor: EstadoFiltro): void {
        this.estado.set(valor);
        this.pagina.set(0);
        this.cargar();
    }

    irPagina(n: number): void {
        if (n < 0 || n >= this.totalPaginas()) return;
        this.pagina.set(n);
        this.cargar();
    }


    async eliminar(p: PersonaLista): Promise<void> {
        const ok = await this.confirm.confirmar('¿Seguro de Eliminar Datos de la Persona?', p.apellidosNombres);
        if (!ok) return;
        this.personas.baja(p.codper).subscribe({
            next: () => { this.avisar('ok', 'La persona fue dada de baja'); this.cargar(); },
            error: (e: HttpErrorResponse) => this.mostrarError(e, 'No se pudo dar de baja')
        });
    }

    async habilitar(p: PersonaLista): Promise<void> {
        const ok = await this.confirm.confirmar('¿Seguro de Habilitar a la Persona?', p.apellidosNombres);
        if (!ok) return;
        this.personas.habilitar(p.codper).subscribe({
            next: () => { this.avisar('ok', 'La persona fue habilitada'); this.cargar(); },
            error: (e: HttpErrorResponse) => this.mostrarError(e, 'No se pudo habilitar')
        });
    }

    
    nuevo(): void { this.modalPersona.set({ codper: null }); }
    modificar(p: PersonaLista): void { this.modalPersona.set({ codper: p.codper }); }

    onGuardado(mensaje: string): void {
        this.modalPersona.set(null);
        this.avisar('ok', mensaje);
        this.cargar();
    }
    acceso(p: PersonaLista): void {
        this.modalAcceso.set({
            codper: p.codper,
            tieneUsuario: p.tieneUsuario,
            nombre: p.apellidosNombres
        });
    }
    ver(p: PersonaLista): void {
        const w = abrirImpresion();
        if (!w) return;
        this.personas.obtener(p.codper).subscribe({
            next: (detalle) => imprimirEn(w, `Ficha de ${p.apellidosNombres}`, detalle),
            error: (e: HttpErrorResponse) => {
                w.close();
                this.mostrarError(e, 'No se pudo cargar la ficha');
            }
        });
    }
    

    avisar(tipo: 'ok' | 'error', texto: string): void {
        this.aviso.set({ tipo, texto });
        clearTimeout(this.temporizador);
        this.temporizador = setTimeout(() => this.aviso.set(null), 4000);
    }

    private mostrarError(e: HttpErrorResponse, porDefecto: string): void {
        let texto = porDefecto;
        if (e.status === 0) texto = 'No hay conexión con el servidor';
        else if (e.status === 401 || e.status === 403) texto = 'Sesión no válida o vencida. Vuelve a conectarte.';
        else if (e.error?.mensaje) texto = e.error.mensaje;
        this.avisar('error', texto);
    }
}