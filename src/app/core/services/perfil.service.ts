import { Injectable, inject } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { API_URL } from "../api.config";

export interface Perfil {
  codper: number;
  nombreCompleto: string;
  foto: string | null;
}

@Injectable({ providedIn: "root" })
export class PerfilService {
  private http = inject(HttpClient);

  obtener() {
    return this.http.get<Perfil>(`${API_URL}/perfil`);
  }

  subirFoto(f: File) {
    const datos = new FormData();
    datos.append("foto", f);
    return this.http.post<{ foto: string }>(`${API_URL}/perfil/foto`, datos);
  }

  salir() {
    return this.http.post<void>(`${API_URL}/sesion/salir`, {});
  }
}