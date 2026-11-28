import { Component, inject, signal, afterNextRender } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { BibliotecaApi, Fila, Pagina, mensaje, hoy } from '../../core/services/biblioteca-api.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { abrirImpresion } from '../../shared/impresion';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-circulacion', standalone: true, imports: [FormsModule],
  templateUrl: './circulacion.component.html', styleUrl: './circulacion.component.css'
})
export class CirculacionComponent {
  private api=inject(BibliotecaApi); private confirm=inject(ConfirmService); private route=inject(ActivatedRoute);
  modo=this.route.snapshot.data['modo'] as string;
  get titulo(){return this.modo==='prestamos'?'Gestión de préstamos':this.modo==='devoluciones'?'Gestión de devoluciones':'Anulación de devoluciones';}
  get ruta(){return '/'+this.modo;}
  get clave(){return this.modo==='anular-devoluciones'?'codd':'codp';}
  desde=''; hasta=''; texto=''; inventario=''; estado=1; pagina=0;
  filas=signal<Fila[]>([]); detalle=signal<Fila[]>([]); seleccionado=signal<Fila|null>(null);
  total=signal(0); paginas=signal(0); aviso=signal(''); error=signal(false); ocupado=signal(false);
  marcados=signal<number[]>([]); modal=signal(false); errorModal=signal('');
  personas=signal<Fila[]>([]); disponibles=signal<Fila[]>([]); elegidos=signal<Fila[]>([]);
  filtroPersona=''; filtroEjemplar=''; ci:number|null=null; codinv:number|null=null; fecha=hoy(); fini=hoy(); ffin=hoy(); tipopres=1;
  private carga=0; private cargaDetalle=0;
  constructor(){afterNextRender(()=>this.cargar());}
  notificar(texto:string, error=false){this.aviso.set(texto);this.error.set(error);}
  filtrar(){this.pagina=0;this.cargar();}
  cargar(){
    const turno=++this.carga; ++this.cargaDetalle; this.seleccionado.set(null);this.detalle.set([]);this.marcados.set([]);
    this.api.get<Pagina>(this.ruta,{desde:this.desde,hasta:this.hasta,texto:this.texto,estado:this.estado,pagina:this.pagina,inventario:this.inventario}).subscribe({
      next:p=>{if(turno!==this.carga)return;this.filas.set(p.contenido);this.total.set(p.totalElementos);this.paginas.set(p.totalPaginas);if(this.pagina>0&&p.contenido.length===0){this.pagina--;this.cargar();}},
      error:e=>{if(turno!==this.carga)return;this.filas.set([]);this.total.set(0);this.paginas.set(0);this.notificar(mensaje(e),true);}
    });
  }
  seleccionar(f:Fila){const turno=++this.cargaDetalle;this.seleccionado.set(f);this.detalle.set([]);this.marcados.set([]);this.api.get<Fila[]>(`${this.ruta}/${f[this.clave]}/detalle`).subscribe({next:d=>{if(turno===this.cargaDetalle)this.detalle.set(d);},error:e=>{if(turno===this.cargaDetalle)this.notificar(mensaje(e),true);}});}
  cambiarMarca(id:number, checked:boolean){this.marcados.update(a=>checked?[...new Set([...a,id])]:a.filter(x=>x!==id));}
  nuevo(){this.ci=null;this.codinv=null;this.fecha=this.fini=this.ffin=hoy();this.tipopres=1;this.elegidos.set([]);this.filtroPersona=this.filtroEjemplar='';this.errorModal.set('');this.modal.set(true);this.buscarPersonas();this.buscarEjemplares();}
  buscarPersonas(){this.api.get<Fila[]>('/prestamos/personas',{texto:this.filtroPersona}).subscribe({next:r=>{this.personas.set(r);if(!r.some(x=>x['ci']===this.ci))this.ci=null;},error:e=>this.errorModal.set(mensaje(e))});}
  buscarEjemplares(){this.api.get<Fila[]>('/prestamos/disponibles',{texto:this.filtroEjemplar}).subscribe({next:r=>{this.disponibles.set(r);this.codinv=null;},error:e=>this.errorModal.set(mensaje(e))});}
  agregar(){const f=this.disponibles().find(x=>x['codinv']===this.codinv);if(f&&!this.elegidos().some(x=>x['codinv']===this.codinv)){this.elegidos.update(a=>[...a,f]);this.errorModal.set('');}this.codinv=null;}
  yaElegido(id:number){return this.elegidos().some(x=>x['codinv']===id);}
  quitar(id:number){this.elegidos.update(a=>a.filter(x=>x['codinv']!==id));}
  async guardar(){
    if(this.ocupado())return;
    if(!this.ci||!this.elegidos().length||!this.fecha||!this.fini||!this.ffin||this.fecha>this.fini||this.fini>this.ffin){this.errorModal.set('Seleccione persona y ejemplares y revise las fechas.');return;}
    if(!await this.confirm.confirmar('¿Registrar el préstamo?'))return;
    this.ocupado.set(true);
    try{const r=await firstValueFrom(this.api.post<{codp:number}>('/prestamos',{ci:this.ci,fecha:this.fecha,fini:this.fini,ffin:this.ffin,tipopres:this.tipopres,ejemplares:this.elegidos().map(x=>x['codinv'])}));this.modal.set(false);this.notificar('Préstamo #'+r.codp+' registrado.');this.estado=1;this.filtrar();}catch(e){this.errorModal.set(mensaje(e));}finally{this.ocupado.set(false);}
  }
  async anular(f:Fila){if(this.ocupado()||!await this.confirm.confirmar('¿Anular '+(this.modo==='prestamos'?'el préstamo':'la devolución')+' #'+f[this.clave]+'?'))return;this.ocupado.set(true);try{await firstValueFrom(this.api.put(`${this.ruta}/${f[this.clave]}/baja`));this.notificar('Anulación realizada.');this.cargar();}catch(e){this.notificar(mensaje(e),true);}finally{this.ocupado.set(false);}}
  async devolver(){const f=this.seleccionado();const ids=[...this.marcados()];if(!f||!ids.length||this.ocupado()||!await this.confirm.confirmar('¿Registrar la devolución de '+ids.length+' ejemplar(es)?'))return;this.ocupado.set(true);try{const r=await firstValueFrom(this.api.post<{codd:number}>(`/devoluciones/${f['codp']}`,{ejemplares:ids}));this.notificar('Devolución #'+r.codd+' registrada.');this.cargar();}catch(e){this.notificar(mensaje(e),true);}finally{this.ocupado.set(false);}}
  async imprimir(f:Fila){const w=abrirImpresion();if(!w)return;try{const d=await firstValueFrom(this.api.get<Fila[]>(`${this.ruta}/${f[this.clave]}/detalle`));const doc=w.document;doc.title='Comprobante de préstamo #'+f['codp'];doc.body.replaceChildren();const h=doc.createElement('h1');h.textContent=doc.title;doc.body.append(h);for(const [k,v] of Object.entries({'Persona':f['persona'],'CI':f['ci'],'Fecha':f['fecha'],'Inicio':f['fini'],'Fin':f['ffin'],'Tipo':f['tipopres']===1?'Domicilio':'Sala','Responsable':f['login'],'Estado':f['estado']===1?'Activo':'Anulado'})){const p=doc.createElement('p');p.textContent=k+': '+v;doc.body.append(p);}const list=doc.createElement('ul');for(const row of d){const li=doc.createElement('li');li.textContent='#'+row['codinv']+' — '+row['titulo']+' — '+(f['estado']===0?'Anulado':row['estado']===1?'Prestado':'Devuelto');list.append(li);}doc.body.append(list);const b=doc.createElement('button');b.textContent='Imprimir / Guardar PDF';b.onclick=()=>w.print();doc.body.append(b);const style=doc.createElement('style');style.textContent='body{font:16px Arial;margin:40px} @media print{button{display:none}}';doc.head.append(style);}catch(e){w.close();this.notificar(mensaje(e),true);}}
}
