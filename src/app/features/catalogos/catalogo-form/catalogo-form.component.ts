import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, ValidatorFn, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { CatalogoApiService } from '../../../core/services/catalogo-api.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CampoConfig, CatalogoConfig, FilaCatalogo } from '../../../core/models/catalogo.model';

@Component({
    selector: 'app-catalogo-form',
    standalone: true,
    imports: [ReactiveFormsModule],
    templateUrl: './catalogo-form.component.html',
    styleUrl: './catalogo-form.component.css'
})
export class CatalogoFormComponent implements OnInit {
    config = input.required<CatalogoConfig>();
    fila = input<FilaCatalogo | null>(null);      
    cerrar = output<void>();
    guardado = output<string>();

    private api = inject(CatalogoApiService);
    private confirm = inject(ConfirmService);

    form!: FormGroup;
    guardando = signal(false);
    error = signal('');

    ngOnInit(): void {
        const controles: Record<string, FormControl> = {};
        const fila = this.fila();

        for (const c of this.config().campos) {
            const validadores: ValidatorFn[] = [];
            if (c.requerido) validadores.push(Validators.required);
            if (c.maxLength) validadores.push(Validators.maxLength(c.maxLength));

            const inicial = fila ? (fila[c.clave] ?? this.valorPorDefecto(c)) : this.valorPorDefecto(c);
            controles[c.clave] = new FormControl(inicial, validadores);
        }
        this.form = new FormGroup(controles);
    }

   private valorPorDefecto(c: CampoConfig): string | boolean | number {
        return c.valorInicial ?? (c.tipo === 'check' ? false : c.tipo === 'numero' ? 1 : '');
    }

    invalido(clave: string): boolean {
        const control = this.form.get(clave);
        return !!control && control.touched && control.invalid;
    }

    async guardar(): Promise<void> {
        this.error.set('');

        if (this.form.invalid) {
            this.form.markAllAsTouched();
            this.error.set('Revisa los campos marcados en rojo');
            return;
        }

        const cfg = this.config();
        const editando = this.fila() !== null;

     
        const ok = await this.confirm.confirmar(
            editando ? `¿Seguro de modificar ${cfg.sustantivo}?` : `¿Seguro de guardar ${cfg.sustantivo}?`
        );
        if (!ok) return;

        const cuerpo = this.armarCuerpo();
        this.guardando.set(true);

        const peticion = editando
            ? this.api.modificar(cfg.ruta, this.fila()!.id, cuerpo)
            : this.api.crear(cfg.ruta, cuerpo);

        peticion.subscribe({
            next: () => {
                this.guardando.set(false);
                this.guardado.emit(editando ? 'Datos modificados correctamente' : 'Registro guardado correctamente');
            },
            error: (e: HttpErrorResponse) => {
                this.guardando.set(false);
                this.error.set(this.mensaje(e));
            }
        });
    }

    private armarCuerpo(): Record<string, unknown> {
        const cuerpo: Record<string, unknown> = {};
        for (const c of this.config().campos) {
            const v = this.form.get(c.clave)!.value;
            cuerpo[c.clave] = typeof v === 'string' ? v.trim() : v;
        }
        return cuerpo;
    }

    private mensaje(e: HttpErrorResponse): string {
        if (e.status === 0) return 'No hay conexión con el servidor';
        if (e.status === 401 || e.status === 403) return 'Sesión no válida o vencida. Vuelve a conectarte.';
        return e.error?.mensaje ?? 'No se pudo guardar';
    }
}