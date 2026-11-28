import { API_URL } from '../api.config';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface Rol {
    codr: number;
    nombre: string;
}

export interface Proceso {
    codp: number;
    nombre: string;
    enlace: string;
}

export interface MenuConProcesos {
    codm: number;
    nombre: string;
    procesos: Proceso[];
}

@Injectable({ providedIn: 'root' })
export class MenuService {
    private readonly baseUrl = API_URL + '/menu';

    constructor(private http: HttpClient) {}

    misRoles(): Observable<Rol[]> {
        return this.http.get<Rol[]>(`${this.baseUrl}/mis-roles`);
    }

    menusPorRol(codr: number): Observable<MenuConProcesos[]> {
        return this.http.get<MenuConProcesos[]>(`${this.baseUrl}/${codr}`);
    }
}