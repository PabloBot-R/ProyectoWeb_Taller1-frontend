import { API_URL } from '../api.config';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { SesionUsuario } from './auth-state.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
    private readonly baseUrl = API_URL + '/auth';

    constructor(private http: HttpClient) {}

    login(login: string, passwd: string): Observable<SesionUsuario> {
        return this.http
            .post<SesionUsuario>(`${this.baseUrl}/login`, { login, passwd })
            .pipe(
                tap((resp) => {
                    
                    console.log('Respuesta JSON:\n', JSON.stringify(resp, null, 2));
                })
            );
    }
}