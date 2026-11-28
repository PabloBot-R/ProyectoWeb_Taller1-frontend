import { Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { CatalogoApiService } from '../../../core/services/catalogo-api.service';
import { AuthStateService } from '../../../core/services/auth-state.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CampoConfig, CatalogoConfig, FilaCatalogo } from '../../../core/models/catalogo.model';
import { CatalogoFormComponent } from '../catalogo-form/catalogo-form.component';

type EstadoFiltro = 'activos' | 'bajas' | 'todos';

@Component({
    selector: 'app-catalogo',
    standalone: true,
    imports: [CatalogoFormComponent],
    templateUrl: './catalogo.component.html',
    styleUrl: './catalogo.component.css'
})
export class CatalogoComponent {
    private api = inject(CatalogoApiService);
    private auth = inject(AuthStateService);
    private confirm = inject(ConfirmService);

    // La configuración llega por la ruta (data: { config: AREAS }, etc.)
    readonly cfg: CatalogoConfig = inject(ActivatedRoute).snapshot.data['config'];

    texto = signal('');
    estado = signal<EstadoFiltro>('activos');
    pagina = signal(0);

    filas = signal<FilaCatalogo[]>([]);
    totalElementos = signal(0);
    totalPaginas = signal(0);
    cargando = signal(false);
    aviso = signal<{ tipo: 'ok' | 'error'; texto: string } | null>(null);
    modal = signal<{ fila: FilaCatalogo | null } | null>(null);

    conectado = computed(() => this.auth.usuarioActual() !== null);

    paginasVisibles = computed(() => {
        const total = this.totalPaginas();
        const inicio = Math.max(0, Math.min(this.pagina() - 3, total - 7));
        const fin = Math.min(total, inicio + 7);
        return Array.from({ length: fin - inicio }, (_, i) => inicio + i);
    });

    private temporizador: ReturnType<typeof setTimeout> | undefined;

    constructor() {
        // Carga cuando hay sesión (también después de un F5, al restaurarse el token)
        effect(() => {
            if (this.auth.usuarioActual()) {
                untracked(() => this.cargar());
            } else {
                untracked(() => this.filas.set([]));
            }
        });
    }

    // ===== Carga, filtro y paginador =====

    cargar(): void {
        const est = this.estado();
        this.cargando.set(true);
        this.api.listar(
            this.cfg.ruta,
            this.texto(),
            est === 'activos' ? 1 : est === 'bajas' ? 0 : null,
            this.pagina()
        ).subscribe({
            next: (p) => {
                if (p.contenido.length === 0 && p.pagina > 0) {   // la última página quedó vacía: retrocede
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

    onBuscar(valor: string): void {              // ENTER en el filtro
        this.texto.set(valor.trim());
        this.pagina.set(0);
        this.cargar();
    }

    onEstado(valor: EstadoFiltro): void {        // cambia el radio: se ejecuta sin botón
        this.estado.set(valor);
        this.pagina.set(0);
        this.cargar();
    }

    irPagina(n: number): void {
        if (n < 0 || n >= this.totalPaginas()) return;
        this.pagina.set(n);
        this.cargar();
    }

    // ===== Acciones =====

    nuevo(): void { this.modal.set({ fila: null }); }
    modificar(f: FilaCatalogo): void { this.modal.set({ fila: f }); }

    onGuardado(mensaje: string): void {
        this.modal.set(null);
        this.avisar('ok', mensaje);
        this.cargar();
    }

    async eliminar(f: FilaCatalogo): Promise<void> {
        const ok = await this.confirm.confirmar(`¿Seguro de Eliminar ${this.cfg.sustantivo}?`, f[this.cfg.campoNombre]);
        if (!ok) return;
        this.api.baja(this.cfg.ruta, f.id).subscribe({
            next: () => { this.avisar('ok', 'El registro fue dado de baja'); this.cargar(); },
            error: (e: HttpErrorResponse) => this.mostrarError(e, 'No se pudo dar de baja')
        });
    }

    async habilitar(f: FilaCatalogo): Promise<void> {
        const ok = await this.confirm.confirmar(`¿Seguro de habilitar ${this.cfg.sustantivo}?`, f[this.cfg.campoNombre]);
        if (!ok) return;
        this.api.habilitar(this.cfg.ruta, f.id).subscribe({
            next: () => { this.avisar('ok', 'El registro fue habilitado'); this.cargar(); },
            error: (e: HttpErrorResponse) => this.mostrarError(e, 'No se pudo habilitar')
        });
    }

    // V: abre una ventana con los datos completos y la manda a imprimir
    ver(f: FilaCatalogo): void {
        const filasHtml = [
            `<tr><th>${this.esc(this.cfg.columnaNombre)}</th><td>${this.esc(String(f[this.cfg.campoNombre] ?? ''))}</td></tr>`,
            ...this.cfg.campos.map(c =>
                `<tr><th>${this.esc(c.etiqueta)}</th><td>${this.esc(this.textoCampo(c, f[c.clave]))}</td></tr>`),
            `<tr><th>Estado</th><td>${f.estado === 1 ? 'Activo' : 'Baja'}</td></tr>`
        ].join('');

        const ventana = window.open('', '_blank', 'width=520,height=420');
        if (!ventana) {
            this.avisar('error', 'El navegador bloqueó la ventana. Permite las ventanas emergentes.');
            return;
        }
        ventana.document.write(
            `<!doctype html><html><head><meta charset="utf-8"><title>Datos completos</title>
             <style>body{font-family:Arial,sans-serif;padding:24px}
             h2{border-bottom:2px solid #1879e1;padding-bottom:6px}
             th{text-align:left;padding:6px 18px 6px 0}td{padding:6px 0}</style></head>
             <body><h2>Datos completos</h2><table>${filasHtml}</table></body></html>`
        );
        ventana.document.close();
        ventana.focus();
        ventana.print();
    }

    private textoCampo(c: CampoConfig, valor: any): string {
        if (c.tipo === 'radio') return c.opciones?.find(o => o.valor === valor)?.etiqueta ?? '';
        if (c.tipo === 'check') return valor ? 'Sí' : 'No';
        return String(valor ?? '');
    }

    // Escapa el texto antes de meterlo en HTML (evita inyectar código)
    private esc(t: string): string {
        return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }

    // ===== Mensajes =====

    private avisar(tipo: 'ok' | 'error', texto: string): void {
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