export interface PersonaLista {
    codper: number;
    apellidosNombres: string;
    tipoper: 'A' | 'P';
    estado: number;           
    foto: string | null;
    tieneUsuario: boolean;     
    login: string | null;
}

export interface Pagina<T> {
    contenido: T[];
    pagina: number;
    tamanio: number;
    totalElementos: number;
    totalPaginas: number;
}

export interface PersonaDetalle {
    codper: number;
    cedula: number | null;
    nombre: string;
    ap: string | null;
    am: string | null;
    genero: 'M' | 'F';
    tipoper: 'A' | 'P';
    estado: number;
    foto: string | null;
    telefonos: string[];
}

export interface PersonaRequest {
    cedula: number | null;
    nombre: string;
    ap: string;
    am: string;
    genero: string;
    tipoper: string;
    telefonos: string[];
}

export interface CrearAcceso {
    login: string;
    passwd: string;
    repetirPasswd: string;
}

export interface ModificarAcceso {
    passwd: string;
    repetirPasswd: string;
}