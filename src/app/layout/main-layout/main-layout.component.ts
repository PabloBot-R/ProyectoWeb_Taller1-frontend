import { FotoModalComponent } from "../../shared/components/foto-modal/foto-modal.component";
import {
  Component,
  HostListener,
  afterNextRender,
  inject,
  signal,
} from "@angular/core";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { LoginModalComponent } from "../../shared/components/login-modal/login-modal.component";
import { AuthStateService } from "../../core/services/auth-state.service";
import { Sistema } from "../../core/services/sistema";
import { MenuService, MenuConProcesos, Rol } from "../../core/services/menu.service";
import { ConfirmDialogComponent } from "../../shared/components/confirm-dialog/confirm-dialog.component";
import { PerfilService, Perfil } from "../../core/services/perfil.service";
import { fotoUrl } from "../../core/api.config";

@Component({
  selector: "app-main-layout",
  standalone: true,
  imports: [
    FotoModalComponent,
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    LoginModalComponent,
    ConfirmDialogComponent,
  ],
  templateUrl: "./main-layout.component.html",
  styleUrl: "./main-layout.component.css",
})
export class MainLayoutComponent {
  private authState = inject(AuthStateService);
  private sistemaService = inject(Sistema);
  private menuService = inject(MenuService);
  private router = inject(Router);
  private perfilService = inject(PerfilService);

  fechaLiteral = signal("");
  roles = signal<Rol[]>([]);
  rolSeleccionado = signal<number | null>(null);
  menus = signal<MenuConProcesos[]>([]);
  saludo = signal("");
  mostrarFoto = false;
  errorSesion = "";

  perfil = signal<Perfil | null>(null);
  readonly fotoUrl = fotoUrl;

  sidebarAbierto = false;
  panelUsuarioAbierto = false;
  mostrarModalLogin = false;

  private readonly breakpoint = 768;
  private esResponsive = false;

  constructor() {
    this.sistemaService.obtenerFechaLit().subscribe({
      next: (fecha) => this.fechaLiteral.set(fecha),
      error: () => this.fechaLiteral.set("Fecha no disponible"),
    });

    afterNextRender(() => {
      this.verificarResponsive();
      this.authState.restaurar();
      if (this.authState.usuarioActual()) {
        this.cargarRoles();
      }
    });
  }

  @HostListener("window:resize", [])
  onResize(): void {
    this.verificarResponsive();
  }

  private verificarResponsive(): void {
    const esResponsiveAhora = window.innerWidth < this.breakpoint;
    if (esResponsiveAhora !== this.esResponsive) {
      this.esResponsive = esResponsiveAhora;
      if (this.esResponsive) {
        console.log("Responsive activado");
      }
    }
  }

  private cargarRoles(): void {
    const sesion = this.authState.usuarioActual();
    this.menuService.misRoles().subscribe({
      next: (roles) => {
        if (this.authState.usuarioActual() !== sesion) return;
        this.cargarPerfil();
        this.roles.set(roles);
        if (roles.length > 0) {
          this.rolSeleccionado.set(roles[0].codr);
          this.cargarMenus(roles[0].codr);
        } else {
          this.rolSeleccionado.set(null);
          this.menus.set([]);
        }
      },
      error: (e) => {
        if (e.status === 401) this.limpiarSesion();
        else this.errorSesion = "No se pudieron cargar los roles";
      },
    });
  }

  private cargarMenus(codr: number): void {
    const sesion = this.authState.usuarioActual();
    this.menus.set([]);
    this.menuService.menusPorRol(codr).subscribe({
      next: (menus) => {
        if (
          this.authState.usuarioActual() === sesion &&
          this.rolSeleccionado() === codr
        ) {
          this.menus.set(menus);
        }
      },
      error: () => this.menus.set([]),
    });
  }

  cargarPerfil(): void {
    const sesion = this.authState.usuarioActual();
    if (!sesion) {
      this.perfil.set(null);
      return;
    }
    this.perfilService.obtener().subscribe({
      next: (perfil) => {
        if (this.authState.usuarioActual() === sesion) {
          this.perfil.set(perfil);
        }
      },
      error: () => {
        if (this.authState.usuarioActual() === sesion) {
          this.perfil.set(null);
        }
      },
    });
  }

  onRolChange(event: Event): void {
    const codr = Number((event.target as HTMLSelectElement).value);
    this.rolSeleccionado.set(codr);
    this.cargarMenus(codr);
  }

  onLoginExitoso(): void {
    this.mostrarModalLogin = false;
    this.cargarRoles();
  }

  onDesconectar(): void {
    this.perfilService.salir().subscribe({
      next: () => {
        this.limpiarSesion();
        this.panelUsuarioAbierto = false;
        this.router.navigateByUrl("/");
      },
      error: (e) => {
        if (e.status === 401) {
          this.limpiarSesion();
          this.router.navigateByUrl("/");
        } else {
          this.errorSesion = "No se pudo cerrar en el servidor. Intenta de nuevo.";
        }
      },
    });
  }

  private limpiarSesion(): void {
    this.authState.desconectar();
    this.perfil.set(null);
    this.mostrarFoto = false;
    this.roles.set([]);
    this.rolSeleccionado.set(null);
    this.menus.set([]);
  }

  usuarioConectado() {
    return this.authState.usuarioActual();
  }

  toggleSidebar(): void {
    this.sidebarAbierto = !this.sidebarAbierto;
  }

  cerrarSidebarMovil(): void {
    this.sidebarAbierto = false;
  }

  togglePanelUsuario(): void {
    this.panelUsuarioAbierto = !this.panelUsuarioAbierto;
  }

  abrirModalLogin(): void {
    this.panelUsuarioAbierto = false;
    this.mostrarModalLogin = true;
  }

  onCambiarFoto(): void {
    if (this.usuarioConectado()) {
      this.panelUsuarioAbierto = false;
      this.mostrarFoto = true;
    }
  }
}