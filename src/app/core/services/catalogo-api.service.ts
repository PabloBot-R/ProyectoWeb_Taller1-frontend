import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { API_URL } from '../api.config';
import { Pagina } from '../models/persona.model';
import { FilaCatalogo } from '../models/catalogo.model';

@Injectable({ providedIn: 'root' })
export class CatalogoApiService {
    private http = inject(HttpClient);

    listar(ruta: string, texto: string, estado: number | null, pagina: number): Observable<Pagina<FilaCatalogo>> {
        let params = new HttpParams().set('pagina', pagina).set('texto', texto);
        if (estado !== null) {
            params = params.set('estado', estado);
        }
        return this.http.get<Pagina<FilaCatalogo>>(`${API_URL}/${ruta}`, { params });
    }

    crear(ruta: string, cuerpo: Record<string, unknown>): Observable<FilaCatalogo> {
        return this.http.post<FilaCatalogo>(`${API_URL}/${ruta}`, cuerpo);
    }

    modificar(ruta: string, id: number, cuerpo: Record<string, unknown>): Observable<FilaCatalogo> {
        return this.http.put<FilaCatalogo>(`${API_URL}/${ruta}/${id}`, cuerpo);
    }

    baja(ruta: string, id: number): Observable<void> {
        return this.http.put<void>(`${API_URL}/${ruta}/${id}/baja`, {});
    }

    habilitar(ruta: string, id: number): Observable<void> {
        return this.http.put<void>(`${API_URL}/${ruta}/${id}/habilitar`, {});
    }
}