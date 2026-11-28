import { Component, OnInit, inject, input, output, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { PersonaService } from '../../../core/services/persona.service';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-acceso-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './acceso-modal.component.html',
  styleUrl: './acceso-modal.component.css'
})
export class AccesoModalComponent implements OnInit {
  codper = input.required<number>();
  tieneUsuario = input.required<boolean>();
  nombrePersona = input.required<string>();

  cerrar = output<void>();
  guardado = output<string>();

  private fb = inject(FormBuilder);
  private personas = inject(PersonaService);
  private confirm = inject(ConfirmService);

  form = this.fb.nonNullable.group({
    login: ['', [Validators.required, Validators.maxLength(20)]],
    passwd: ['', [Validators.required, Validators.minLength(3)]],
    repetirPasswd: ['', [Validators.required]]
  });

  guardando = signal(false);
  error = signal('');

  ngOnInit(): void {
    if (this.tieneUsuario()) {
      this.form.controls.login.disable();
    }
  }

  async guardar(): Promise<void> {
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('Revisa los campos ingresados');
      return;
    }

    const { login, passwd, repetirPasswd } = this.form.getRawValue();

    if (passwd !== repetirPasswd) {
      this.error.set('Las contraseñas no coinciden');
      return;
    }

    const esNuevo = !this.tieneUsuario();
    const mensaje = esNuevo
      ? `¿Seguro de asignar acceso a ${this.nombrePersona()}?`
      : `¿Seguro de cambiar la contraseña de ${this.nombrePersona()}?`;

    const ok = await this.confirm.confirmar(mensaje);
    if (!ok) return;

    this.guardando.set(true);

    const peticion = esNuevo
      ? this.personas.asignarAcceso(this.codper(), { login, passwd, repetirPasswd })
      : this.personas.modificarAcceso(this.codper(), { passwd, repetirPasswd });

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.guardado.emit(
          esNuevo ? 'Acceso asignado correctamente' : 'Contraseña actualizada correctamente'
        );
      },
      error: (e: HttpErrorResponse) => {
        this.guardando.set(false);
        this.error.set(e.error?.mensaje ?? 'Ocurrió un error al guardar');
      }
    });
  }
}