import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import {
    CrearAcceso, ModificarAcceso, Pagina, PersonaDetalle, PersonaLista, PersonaRequest
} from '../models/persona.model';

export interface FiltrosPersona {
    texto: string;
    tipo: string;              
    estado: number | null;     
    pagina: number;
}

@Injectable({ providedIn: 'root' })
export class PersonaService {
    private http = inject(HttpClient);
    private readonly url = `${API_URL}/personas`;

    listar(f: FiltrosPersona): Observable<Pagina<PersonaLista>> {
        let params = new HttpParams()
            .set('pagina', f.pagina)
            .set('texto', f.texto)
            .set('tipo', f.tipo);
        if (f.estado !== null) {
            params = params.set('estado', f.estado);
        }
        return this.http.get<Pagina<PersonaLista>>(this.url, { params });
    }

    obtener(codper: number): Observable<PersonaDetalle> {
        return this.http.get<PersonaDetalle>(`${this.url}/${codper}`);
    }

    crear(req: PersonaRequest): Observable<PersonaDetalle> {
        return this.http.post<PersonaDetalle>(this.url, req);
    }

    modificar(codper: number, req: PersonaRequest): Observable<PersonaDetalle> {
        return this.http.put<PersonaDetalle>(`${this.url}/${codper}`, req);
    }

    baja(codper: number): Observable<void> {
        return this.http.put<void>(`${this.url}/${codper}/baja`, {});
    }

    habilitar(codper: number): Observable<void> {
        return this.http.put<void>(`${this.url}/${codper}/habilitar`, {});
    }

    subirFoto(codper: number, archivo: File): Observable<{ foto: string }> {
        const datos = new FormData();
        datos.append('foto', archivo);
        return this.http.post<{ foto: string }>(`${this.url}/${codper}/foto`, datos);
    }

    asignarAcceso(codper: number, req: CrearAcceso): Observable<void> {
        return this.http.post<void>(`${this.url}/${codper}/acceso`, req);
    }

    modificarAcceso(codper: number, req: ModificarAcceso): Observable<void> {
        return this.http.put<void>(`${this.url}/${codper}/acceso`, req);
    }
}