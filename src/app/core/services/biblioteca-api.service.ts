import { Injectable, inject } from "@angular/core";
import { HttpClient, HttpParams } from "@angular/common/http";
import { API_URL } from "../api.config";

export interface Fila {
  [campo: string]: any;
}

export interface Pagina {
  contenido: Fila[];
  pagina: number;
  tamanio: number;
  totalElementos: number;
  totalPaginas: number;
}

@Injectable({ providedIn: "root" })
export class BibliotecaApi {
  private http = inject(HttpClient);

  get<T>(ruta: string, filtros: Record<string, string | number> = {}) {
    let params = new HttpParams();
    for (const [k, v] of Object.entries(filtros)) {
      params = params.set(k, v);
    }
    return this.http.get<T>(API_URL + ruta, { params });
  }

  post<T = void>(ruta: string, body: unknown) {
    return this.http.post<T>(API_URL + ruta, body);
  }

  put<T = void>(ruta: string, body: unknown = {}) {
    return this.http.put<T>(API_URL + ruta, body);
  }

  postForm<T = any>(ruta: string, datos: FormData) {
    return this.http.post<T>(API_URL + ruta, datos);
  }

  getBlob(ruta: string) {
    return this.http.get(API_URL + ruta, { responseType: "blob" });
  }
}

export function mensaje(e: any): string {
  if (e.status === 0) return "No hay conexion con el backend. Revisa puerto y CORS.";
  if (e.status === 401) return "Sesion vencida. Vuelve a conectarte.";
  if (e.status === 403) return "Tu usuario no tiene permiso para esta operacion.";
  return e.error?.mensaje ?? e.error?.detail ?? "No se pudo completar la operacion.";
}

export function hoy(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}