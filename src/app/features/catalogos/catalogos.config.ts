import { CatalogoConfig } from '../../core/models/catalogo.model';

export const AREAS: CatalogoConfig = {
    ruta: 'areas',
    titulo: 'Gestión Áreas:',
    tituloNuevo: 'Adicionar Areas..',
    tituloModificar: 'Modificar Datos del Area..',
    etiquetaBotonNuevo: 'Nueva Area',
    columnaNombre: 'Nombre',
    campoNombre: 'nombre',
    sustantivo: 'el área',
    placeholderFiltro: 'Nombre del área (ENTER)',
    campos: [
        { clave: 'nombre', etiqueta: 'Nombre del Área', tipo: 'texto', maxLength: 40, requerido: true },
        { clave: 'nivel', etiqueta: 'Nivel', tipo: 'numero', requerido: true, valorInicial: 1 }
    ]
};

export const EDITORIALES: CatalogoConfig = {
    ruta: 'editoriales',
    titulo: 'Gestión Editoriales:',
    tituloNuevo: 'Adicionar Editoriales..',
    tituloModificar: 'Modificar Datos de la Editorial..',
    etiquetaBotonNuevo: 'Nueva Editorial',
    columnaNombre: 'Nombre',
    campoNombre: 'nombre',
    sustantivo: 'la editorial',
    placeholderFiltro: 'Nombre de la editorial (ENTER)',
    campos: [
        { clave: 'nombre', etiqueta: 'Nombre de la Editorial', tipo: 'texto', maxLength: 40, requerido: true }
    ]
};

export const TIPOS: CatalogoConfig = {
    ruta: 'tipos',
    titulo: 'Gestión Tipos de Material:',
    tituloNuevo: 'Adicionar Tipos..',
    tituloModificar: 'Modificar Datos de Tipos de Texto..',
    etiquetaBotonNuevo: 'Nuevo Tipo',
    columnaNombre: 'Nombre',
    campoNombre: 'nombre',
    sustantivo: 'el tipo',
    placeholderFiltro: 'Nombre del tipo (ENTER)',
    campos: [
        { clave: 'nombre', etiqueta: 'Nombre del Tipo', tipo: 'texto', maxLength: 40, requerido: true },
        { clave: 'conDocumento', etiqueta: 'Con Documento', tipo: 'check', valorInicial: false }
    ]
};

export const AUTORES: CatalogoConfig = {
    ruta: 'autores',
    titulo: 'Gestión Autores:',
    tituloNuevo: 'Adicionar Nuevo Autor..',
    tituloModificar: 'Modificar Datos del Autor..',
    etiquetaBotonNuevo: 'Nuevo Autor',
    columnaNombre: 'Apellidos y Nombres',
    campoNombre: 'apellidosNombres',
    sustantivo: 'el Autor',
    placeholderFiltro: 'Nombre y apellidos (ENTER)',
    conVer: true,
    campos: [
        { clave: 'nombre', etiqueta: 'Nombre', tipo: 'texto', maxLength: 60, requerido: true },
        { clave: 'ap', etiqueta: 'Ap. Paterno', tipo: 'texto', maxLength: 40 },
        { clave: 'am', etiqueta: 'Ap. Materno', tipo: 'texto', maxLength: 40 },
        {
            clave: 'genero', etiqueta: 'Género', tipo: 'radio', requerido: true, valorInicial: 'M',
            opciones: [
                { valor: 'M', etiqueta: 'Masculino' },
                { valor: 'F', etiqueta: 'Femenino' }
            ]
        }
    ]
};

export const ROLES: CatalogoConfig = {
    ruta: 'roles', titulo: 'Gestión de roles',
    tituloNuevo: 'Adicionar Rol', tituloModificar: 'Modificar Rol',
    etiquetaBotonNuevo: 'Nuevo Rol', columnaNombre: 'Nombre', campoNombre: 'nombre',
    sustantivo: 'el rol', placeholderFiltro: 'Nombre (ENTER)',
    campos: [{ clave: 'nombre', etiqueta: 'Nombre del Rol', tipo: 'texto', maxLength: 40, requerido: true }]
};


export const MENUS: CatalogoConfig = {
    ruta: 'menus', titulo: 'Gestión de menus',
    tituloNuevo: 'Adicionar Menú', tituloModificar: 'Modificar Menú',
    etiquetaBotonNuevo: 'Nuevo Menú', columnaNombre: 'Nombre', campoNombre: 'nombre',
    sustantivo: 'el menú', placeholderFiltro: 'Nombre (ENTER)',
    campos: [{ clave: 'nombre', etiqueta: 'Nombre del Menú', tipo: 'texto', maxLength: 40, requerido: true }]
};
