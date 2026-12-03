(() => {
  "use strict";
  const nav=document.getElementById("calendario-anios-nav");
  const grid2026=document.getElementById("calendario-anio-2026");
  const dinamico=document.getElementById("calendario-anio-dinamico");
  const estado=document.getElementById("calendario-anios-estado");
  if (!nav || !grid2026 || !dinamico || !estado) return;
  const nombres=["Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Setiembre","Octubre","Noviembre","Diciembre"];
  let anios=[2026,2027];
  let seleccionado=2026;
  let registros=null;
  let fallo=false;
  function actualPeru() {
    return Number(new Intl.DateTimeFormat("en-US",{timeZone:"America/Lima",year:"numeric"}).format(new Date()));
  }
  function soloFecha(valor,anio,mes) {
    return typeof valor==="string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)
      && Number(valor.slice(0,4))===anio && Number(valor.slice(5,7))===mes;
  }
  function construirMes(anio,mes) {
    const articulo=document.createElement("article");
    articulo.className="mes";
    const titulo=document.createElement("h3");
    titulo.textContent=nombres[mes-1]+" "+anio;
    const cabecera=document.createElement("div");
    cabecera.className="mes-cabecera";
    cabecera.append(titulo);
    articulo.append(cabecera);
    const tabla=document.createElement("table");
    tabla.className="calendario-mes calendario-actividades";
    tabla.setAttribute("aria-label","Calendario de actividades de "+nombres[mes-1].toLocaleLowerCase("es")+" "+anio);
    const thead=document.createElement("thead");
    const filaHead=document.createElement("tr");
    for(const texto of ["Lun","Mar","Mié","Jue","Vie"]){
      const th=document.createElement("th");th.scope="col";th.textContent=texto;filaHead.append(th);
    }
    thead.append(filaHead);tabla.append(thead);
    const tbody=document.createElement("tbody");
    const mesRegistros=(registros||[]).filter(reg=>soloFecha(reg?.fecha,anio,mes));
    mesRegistros.sort((a,b)=>a.fecha.localeCompare(b.fecha)||Number(a.orden||0)-Number(b.orden||0));
    const porFecha=new Map();
    for(const reg of mesRegistros){
      if(!porFecha.has(reg.fecha))porFecha.set(reg.fecha,[]);
      porFecha.get(reg.fecha).push(reg);
    }
    const primero=new Date(Date.UTC(anio,mes-1,1));
    const desfase=(primero.getUTCDay()+6)%7;
    const ultimo=new Date(Date.UTC(anio,mes,0)).getUTCDate();
    for(let inicio=1-desfase;inicio<=ultimo;inicio+=7){
      if(inicio+4<1)continue;
      const fila=document.createElement("tr");
      for(let col=0;col<5;col++){
        const dia=inicio+col;
        const celda=document.createElement("td");
        if(dia<1||dia>ultimo){
          celda.className="vacio";
        }else{
          const fecha=String(anio)+"-"+String(mes).padStart(2,"0")+"-"+String(dia).padStart(2,"0");
          celda.dataset.fecha=fecha;
          const numero=document.createElement("span");numero.className="numero-dia";numero.textContent=String(dia);celda.append(numero);
          const actividades=porFecha.get(fecha)||[];
          if(actividades.length>1){celda.classList.add("celda-multiples-actividades");celda.dataset.actividades=String(actividades.length);}
          const clase=actividades.find(reg=>["feriado","lunes-colegiado","sin-foto-consentimiento"].includes(reg.clase_css))?.clase_css;
          if(clase)celda.classList.add(clase);
          for(const reg of actividades){
            const bloque=document.createElement("div");bloque.className="datos-actividad";
            if(reg.fuente==="capacitaciones")bloque.classList.add("actividad-capacitacion-supabase");
            const lineas=Array.isArray(reg.contenido_lineas)?reg.contenido_lineas.filter(x=>typeof x==="string"&&x.trim()):[];
            for(const [i,linea] of lineas.entries()){
              const nodo=document.createElement(i===0?"strong":"span");nodo.textContent=linea;bloque.append(nodo);
            }
            if(!lineas.length)bloque.textContent="Actividad publicada";
            if(reg.estado==="cancelada"){
              const estadoActividad=document.createElement("span");estadoActividad.textContent="Cancelada";bloque.append(estadoActividad);
            }
            celda.append(bloque);
          }
        }
        fila.append(celda);
      }
      if(fila.children.length)tbody.append(fila);
    }
    tabla.append(tbody);articulo.append(tabla);
    // Mantener consultables las actividades publicadas en sábado o domingo.
    const finSemana=mesRegistros.filter(reg=>[0,6].includes(new Date(reg.fecha+"T00:00:00Z").getUTCDay()));
    if(finSemana.length){
      const aviso=document.createElement("p");aviso.textContent="Actividades publicadas en fin de semana";articulo.append(aviso);
      const lista=document.createElement("ul");
      for(const reg of finSemana){
        const item=document.createElement("li");
        const lineas=Array.isArray(reg.contenido_lineas)?reg.contenido_lineas.filter(x=>typeof x==="string"&&x.trim()):[];
        item.textContent=reg.fecha+" · "+(lineas.join(" · ")||"Actividad publicada")+(reg.estado==="cancelada"?" · Cancelada":"");lista.append(item);
      }
      articulo.append(lista);
    }
    return articulo;
  }
  function actualizar() {
    grid2026.hidden=seleccionado!==2026;
    dinamico.hidden=seleccionado===2026;
    estado.textContent="Calendario institucional "+seleccionado+
      (registros===null && !fallo?". Cargando actividades publicadas.":fallo?". No se pudo verificar la programación publicada.":". Actividades publicadas.");
    nav.querySelectorAll("button").forEach(b=>{
      const activo=Number(b.dataset.anio)===seleccionado;
      b.setAttribute("aria-pressed",String(activo));
    });
    if(seleccionado!==2026){
      dinamico.replaceChildren();
      for(let m=1;m<=12;m++) dinamico.append(construirMes(seleccionado,m));
    }
  }
  function elegir(anio) {
    if(!anios.includes(anio)) return;
    seleccionado=anio;
    actualizar();
  }
  function construirPestanas(){
    nav.replaceChildren();
    for(const anio of anios){
      const boton=document.createElement("button");
      boton.type="button";
      boton.dataset.anio=String(anio);
      boton.textContent="Calendario "+anio;
      boton.addEventListener("click",()=>elegir(anio));
      nav.append(boton);
    }
    const hoy=actualPeru();
    seleccionado=anios.includes(hoy)?hoy:Math.max(...anios.filter(n=>n<=hoy).length?anios.filter(n=>n<=hoy):[anios[0]]);
    actualizar();
  }
  document.addEventListener("eva:calendario-publico",e=>{
    if(Array.isArray(e.detail?.registros)){registros=e.detail.registros;fallo=false;}
    else {registros=null;fallo=true;}
    actualizar();
  });
  async function iniciar(){
    try{
      const respuesta=await fetch("calendarios-anios.json",{cache:"no-store"});
      if(!respuesta.ok)throw new Error("Configuración no disponible");
      const config=await respuesta.json();
      const validos=Array.isArray(config.anios)?[...new Set(config.anios.filter(v=>Number.isInteger(v)&&v>=2026&&v<=2100))].sort((a,b)=>a-b):[];
      if(validos.includes(2026)&&validos.length)anios=validos;
    }catch{estado.textContent="Usando años de calendario disponibles.";}
    construirPestanas();
  }
  iniciar();
})();
