import { Component, inject, signal, afterNextRender, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { BibliotecaApi, Fila, Pagina, mensaje } from '../../core/services/biblioteca-api.service';
import { API_URL } from '../../core/api.config';

@Component({selector:'app-buscar',standalone:true,imports:[FormsModule],templateUrl: './buscar.component.html',styleUrl: './buscar.component.css'})
export class BuscarComponent implements OnDestroy {
  private api=inject(BibliotecaApi); private sanitizer=inject(DomSanitizer);
  titulo='';autor='';coda=0;code=0;codtipo=0;pagina=0;enlace='';
  filas=signal<Fila[]>([]);areas=signal<Fila[]>([]);editoriales=signal<Fila[]>([]);tipos=signal<Fila[]>([]);
  total=signal(0);paginas=signal(0);error=signal('');seleccionado=signal<Fila|null>(null);visor=signal<SafeResourceUrl|null>(null);private turno=0; private turnoPdf=0; private blobUrl='';
  constructor(){afterNextRender(()=>{this.api.get<{areas:Fila[],editoriales:Fila[],tipos:Fila[]}>('/buscar/catalogos').subscribe({next:r=>{this.areas.set(r.areas);this.editoriales.set(r.editoriales);this.tipos.set(r.tipos);},error:e=>this.error.set(mensaje(e))});this.cargar();});}
  buscar(){this.pagina=0;this.cargar();}
  limpiar(){this.titulo=this.autor='';this.coda=this.code=this.codtipo=0;this.buscar();}
  cargar(){const n=++this.turno;this.error.set('');this.api.get<Pagina>('/buscar',{titulo:this.titulo,autor:this.autor,coda:this.coda,code:this.code,codtipo:this.codtipo,pagina:this.pagina}).subscribe({next:r=>{if(n!==this.turno)return;this.filas.set(r.contenido);this.total.set(r.totalElementos);this.paginas.set(r.totalPaginas);},error:e=>{if(n!==this.turno)return;this.filas.set([]);this.total.set(0);this.paginas.set(0);this.error.set(mensaje(e));}});}
  ver(f:Fila){const id=Number(f['codt']),tipo=Number(f['codtipo']);if(!Number.isInteger(id)||!Number.isInteger(tipo)||id<=0||tipo<=0)return;this.enlace=`${API_URL}/buscar/${id}/${tipo}/pdf`;this.liberar();this.error.set('');this.seleccionado.set(f);const n=++this.turnoPdf;
    this.api.getBlob(`/buscar/${id}/${tipo}/pdf`).subscribe({next:b=>{if(n!==this.turnoPdf)return;this.blobUrl=URL.createObjectURL(b);this.visor.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.blobUrl));},error:()=>{if(n===this.turnoPdf)this.error.set('No se pudo cargar el PDF. Comprueba que el archivo existe en el servidor.');}});}
  private liberar(){++this.turnoPdf;this.visor.set(null);if(this.blobUrl){URL.revokeObjectURL(this.blobUrl);this.blobUrl='';}}
  cerrar(){this.liberar();this.seleccionado.set(null);this.error.set('');}
  ngOnDestroy(){this.liberar();}
}
