import { Component, EventEmitter, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { AuthStateService } from '../../../core/services/auth-state.service';

@Component({
    selector: 'app-login-modal',
    standalone: true,
    imports: [FormsModule],
    templateUrl: './login-modal.component.html',
    styleUrl: './login-modal.component.css'
})
export class LoginModalComponent {
    @Output() cerrar = new EventEmitter<void>();
    @Output() loginExitoso = new EventEmitter<void>();

    login = '';
    passwd = '';
    error = signal('');
    cargando = signal(false);

    constructor(private authService: AuthService, private authState: AuthStateService) {}

    onAceptar(): void {
        if (!this.login || !this.passwd) {
            this.error.set('Usuario y contraseña son obligatorios');
            return;
        }

        this.cargando.set(true);
        this.error.set('');

        this.authService.login(this.login, this.passwd).subscribe({
            next: (sesion) => {
                this.authState.conectar(sesion);
                this.cargando.set(false);
                this.loginExitoso.emit();
            },
            error: () => {
                this.error.set('Usuario o contraseña incorrectos');
                this.cargando.set(false);
            }
        });
    }
}