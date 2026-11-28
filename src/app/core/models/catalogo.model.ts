export interface OpcionCampo {
    valor: string;
    etiqueta: string;
}

export interface CampoConfig {
    clave: string;
    etiqueta: string;
    tipo: 'texto' | 'radio' | 'check' | 'numero';
    maxLength?: number;
    requerido?: boolean;
    opciones?: OpcionCampo[];              
    valorInicial?: string | boolean | number;
}

export interface CatalogoConfig {
    ruta: string;                           
    titulo: string;                         
    tituloNuevo: string;                    
    tituloModificar: string;               
    etiquetaBotonNuevo: string;
    columnaNombre: string;                 
    campoNombre: string;                  
    sustantivo: string;                    
    placeholderFiltro: string;
    campos: CampoConfig[];
    conVer?: boolean;                       
}

export type FilaCatalogo = { id: number; estado: number } & Record<string, any>;