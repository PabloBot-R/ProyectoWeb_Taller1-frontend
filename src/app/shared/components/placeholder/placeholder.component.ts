import { Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router } from '@angular/router';
import { filter, map } from 'rxjs';

@Component({
    selector: 'app-placeholder',
    standalone: true,
    template: `
        @if (ruta() === '/') {
            <h2>Bienvenido</h2>
            <p>Selecciona una opción del menú lateral.</p>
        } @else {
            <h2>CRUD: {{ ruta() }}</h2>
            <p>Pantalla pendiente de implementar.</p>
        }
    `
})
export class PlaceholderComponent {
    private router = inject(Router);

    ruta = toSignal(
        this.router.events.pipe(
            filter(e => e instanceof NavigationEnd),
            map(() => this.router.url)
        ),
        { initialValue: this.router.url }
    );
}