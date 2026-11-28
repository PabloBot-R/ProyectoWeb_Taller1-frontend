import { Component, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthStateService } from '../../core/services/auth-state.service';
import { BibliotecaApi, Pagina, mensaje } from '../../core/services/biblioteca-api.service';

interface Registro { id: string; nombre: string; estado: number; asignado?: boolean; }

@Component({
  selector: 'app-asignaciones', standalone: true, imports: [FormsModule],
  styleUrl: './asignaciones.component.css',
  templateUrl: './asignaciones.component.html'
})
export class AsignacionesComponent {
  private auth = inject(AuthStateService);
  private api = inject(BibliotecaApi);
  readonly cfg = inject(ActivatedRoute).snapshot.data['asignacion'] as {
    ruta: string; titulo: string; izquierda: string; derecha: string;
  };
  origenes = signal<Registro[]>([]); destinos = signal<Registro[]>([]);
  seleccion = signal<Registro | null>(null);
  pagOrigen = signal(0); pagDestino = signal(0);
  totalOrigen = signal(0); totalDestino = signal(0);
  ocupado = signal(false); aviso = signal(''); esError = signal(false);
  filtroOrigen = ''; filtroDestino = ''; filtro = 'todos';
  constructor() {
    // La sesión se restaura después del primer render, o cambia al iniciar/cerrar sesión.
    effect(() => {
      const sesion = this.auth.usuarioActual();
      untracked(() => {
        this.origenes.set([]); this.destinos.set([]); this.seleccion.set(null);
        this.totalOrigen.set(0); this.totalDestino.set(0);
        this.pagOrigen.set(0); this.pagDestino.set(0);
        this.ocupado.set(false); this.aviso.set(''); this.esError.set(false);
        if (sesion?.token) this.cargarOrigen();
      });
    });
  }
  private informar(texto: string, error = false): void { this.aviso.set(texto); this.esError.set(error); }
  buscarOrigen(): void { this.pagOrigen.set(0); this.cargarOrigen(); }
  moverOrigen(delta: number): void { this.pagOrigen.update(p => p + delta); this.cargarOrigen(); }
  private cargarOrigen(): void {
    const sesion = this.auth.usuarioActual();
    if (!sesion?.token) return;
    this.ocupado.set(true);
    this.api.get<Pagina>(`/${this.cfg.ruta}/origenes`, { texto: this.filtroOrigen, pagina: this.pagOrigen() }).subscribe({
      next: p => { if (this.auth.usuarioActual() !== sesion) return; this.origenes.set(p.contenido as Registro[]); this.totalOrigen.set(p.totalElementos); this.ocupado.set(false); },
      error: e => { if (this.auth.usuarioActual() !== sesion) return; this.ocupado.set(false); this.informar(mensaje(e), true); }
    });
  }
  seleccionar(r: Registro): void { this.seleccion.set(r); this.pagDestino.set(0); this.cargarDestino(); }
  buscarDestino(): void { this.pagDestino.set(0); this.cargarDestino(); }
  filtrar(f: string): void { this.filtro = f; this.buscarDestino(); }
  moverDestino(delta: number): void { this.pagDestino.update(p => p + delta); this.cargarDestino(); }
  private cargarDestino(): void {
    const sesion = this.auth.usuarioActual();
    const r = this.seleccion(); if (!r || !sesion?.token) return;
    this.ocupado.set(true);
    this.api.get<Pagina>(`/${this.cfg.ruta}/destinos`, { origen: r.id, texto: this.filtroDestino, filtro: this.filtro, pagina: this.pagDestino() }).subscribe({
      next: p => {
        if (this.auth.usuarioActual() !== sesion) return;
        if (p.contenido.length === 0 && this.pagDestino() > 0) {
          this.pagDestino.set(Math.max(0, p.totalPaginas - 1)); this.cargarDestino(); return;
        }
        this.destinos.set(p.contenido as Registro[]); this.totalDestino.set(p.totalElementos); this.ocupado.set(false);
      },
      error: e => { if (this.auth.usuarioActual() !== sesion) return; this.destinos.set([]); this.ocupado.set(false); this.informar(mensaje(e), true); }
    });
  }
  cambiar(r: Registro, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const valor = input.checked;
    input.checked = !!r.asignado;
    const sesion = this.auth.usuarioActual();
    const origen = this.seleccion(); if (!origen || this.ocupado() || !sesion?.token) return;
    this.ocupado.set(true);
    this.api.put(`/${this.cfg.ruta}`, { origen: origen.id, destino: r.id, asignado: valor }).subscribe({
      next: () => { if (this.auth.usuarioActual() !== sesion) return; this.informar('Asignación guardada'); this.cargarDestino(); },
      error: e => { if (this.auth.usuarioActual() !== sesion) return; this.ocupado.set(false); this.informar(mensaje(e), true); }
    });
  }
}
