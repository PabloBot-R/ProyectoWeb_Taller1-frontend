import { API_URL } from '../api.config';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
interface FechaResponse {
    fechaLit: string;
}

@Injectable({providedIn: 'root'})
export class Sistema {
    private readonly baseUrl = API_URL + '/sistema';

    constructor(private http: HttpClient){}

    obtenerFechaLit(): Observable<string>{
        return this.http.get<FechaResponse>(`${this.baseUrl}/fecha`)
        .pipe(map(respuesta => respuesta.fechaLit));
    }
}
