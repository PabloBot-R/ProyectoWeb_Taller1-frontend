import { Component, OnDestroy, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, FormArray, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, map, of, switchMap } from 'rxjs';
import { PersonaService } from '../../../core/services/persona.service';
import { ConfirmService } from '../../../core/services/confirm.service';
import { PersonaRequest } from '../../../core/models/persona.model';
import { fotoUrl } from '../../../core/api.config';

@Component({
    selector: 'app-persona-form',
    standalone: true,
    imports: [ReactiveFormsModule],
    templateUrl: './persona-form.component.html',
    styleUrl: './persona-form.component.css'
})
export class PersonaFormComponent implements OnInit, OnDestroy {
    codper = input<number | null>(null);
    cerrar = output<void>();
    guardado = output<string>();

    private fb = inject(FormBuilder);
    private personas = inject(PersonaService);
    private confirm = inject(ConfirmService);

    form = this.fb.nonNullable.group({
        cedula: ['', [Validators.pattern(/^\d{1,9}$/)]],
        nombre: ['', [Validators.required, Validators.maxLength(60)]],
        ap: ['', [Validators.maxLength(40)]],
        am: ['', [Validators.maxLength(40)]],
        genero: ['M', Validators.required],
        tipoper: ['P', Validators.required]
    });

    telefonos = new FormArray<FormControl<string>>([]);

    cargando = signal(false);
    cargaFallida = signal(false);
    guardando = signal(false);
    error = signal('');
    vistaPrevia = signal(fotoUrl(null));
    nombreArchivo = signal('');

    private archivo: File | null = null;
    private urlTemporal: string | null = null;

    ngOnInit(): void {
        const id = this.codper();
        if (id === null) {
            this.telefonos.push(this.nuevoTelefono());
            return;
        }

        this.cargando.set(true);
        this.personas.obtener(id).subscribe({
            next: (d) => {
                this.form.patchValue({
                    cedula: d.cedula?.toString() ?? '',
                    nombre: d.nombre,
                    ap: d.ap ?? '',
                    am: d.am ?? '',
                    genero: d.genero,
                    tipoper: d.tipoper
                });
                if (d.cedula != null) {
                    this.form.controls.cedula.disable();
                }
                d.telefonos.forEach(t => this.telefonos.push(this.nuevoTelefono(t)));
                if (d.telefonos.length === 0) this.telefonos.push(this.nuevoTelefono());
                this.vistaPrevia.set(fotoUrl(d.foto));
                this.cargando.set(false);
            },
            error: (e: HttpErrorResponse) => {
                this.error.set(this.mensaje(e, 'No se pudieron cargar los datos'));
                this.cargaFallida.set(true);
                this.cargando.set(false);
            }
        });
    }

    ngOnDestroy(): void {
        this.liberarUrl();
    }


    private nuevoTelefono(valor = ''): FormControl<string> {
        return new FormControl(valor, {
            nonNullable: true,
            validators: [Validators.maxLength(20), Validators.pattern(/^[0-9+\- ]*$/)]
        });
    }

    agregarTelefono(): void {
        this.telefonos.push(this.nuevoTelefono());
    }

    quitarTelefono(i: number): void {
        this.telefonos.removeAt(i);
        if (this.telefonos.length === 0) this.agregarTelefono();
    }

    // Foto

    onArchivo(evento: Event): void {
        const entrada = evento.target as HTMLInputElement;
        const f = entrada.files?.[0];
        if (!f) return;

        if (!f.type.startsWith('image/')) {
            this.error.set('El archivo debe ser una imagen');
            entrada.value = '';
            return;
        }
        if (f.size > 2 * 1024 * 1024) {
            this.error.set('La foto no debe superar los 2 MB');
            entrada.value = '';
            return;
        }

        this.error.set('');
        this.liberarUrl();
        this.archivo = f;
        this.urlTemporal = URL.createObjectURL(f);   // vista previa local, no sube nada todavía
        this.vistaPrevia.set(this.urlTemporal);
        this.nombreArchivo.set(f.name);
    }

    private liberarUrl(): void {
        if (this.urlTemporal) {
            URL.revokeObjectURL(this.urlTemporal);
            this.urlTemporal = null;
        }
    }


    async guardar(): Promise<void> {
        this.error.set('');

        if (this.form.invalid || this.telefonos.invalid) {
            this.form.markAllAsTouched();
            this.telefonos.markAllAsTouched();
            this.error.set('Revisa los campos marcados en rojo');
            return;
        }

        const id = this.codper();
        const ok = await this.confirm.confirmar(
            id === null ? '¿Seguro de Guardar los datos de la persona?'
                        : '¿Seguro de Modificar los datos de la persona?'
        );
        if (!ok) return;

        const v = this.form.getRawValue();
        const req: PersonaRequest = {
            cedula: v.cedula.trim() === '' ? null : Number(v.cedula),
            nombre: v.nombre.trim(),
            ap: v.ap.trim(),
            am: v.am.trim(),
            genero: v.genero,
            tipoper: v.tipoper,
            telefonos: this.telefonos.controls.map(c => c.value.trim()).filter(t => t !== '')
        };

        this.guardando.set(true);
        let fotoFallo = false;

        const operacion = id === null ? this.personas.crear(req) : this.personas.modificar(id, req);

        operacion.pipe(
            // Primero se guardan los datos; luego, si hay foto nueva, se sube con el codper recibido
            switchMap(p => this.archivo
                ? this.personas.subirFoto(p.codper, this.archivo).pipe(
                    catchError(() => { fotoFallo = true; return of(null); }),
                    map(() => p))
                : of(p))
        ).subscribe({
            next: () => {
                this.guardando.set(false);
                const base = id === null ? 'Persona registrada correctamente' : 'Datos modificados correctamente';
                this.guardado.emit(fotoFallo ? `${base}, pero la foto no se pudo subir` : base);
            },
            error: (e: HttpErrorResponse) => {
                this.guardando.set(false);
                this.error.set(this.mensaje(e, 'No se pudo guardar'));
            }
        });
    }

    private mensaje(e: HttpErrorResponse, porDefecto: string): string {
        if (e.status === 0) return 'No hay conexión con el servidor';
        if (e.status === 401 || e.status === 403) return 'Sesión no válida o vencida. Vuelve a conectarte.';
        return e.error?.mensaje ?? porDefecto;
    }
}