const load=document.querySelector('#load'), review=document.querySelector('#review'), end=document.querySelector('#end'), statusText=document.querySelector('#status'), download=document.querySelector('#download');
function duration(){
  if(!end.value || !end.validity.valid) return 0;
  const [h,m]=end.value.split(':').map(Number);
  return h*60+m-540;
}
function refresh(){
  const minutes=duration();
  download.disabled=minutes<=0;
  statusText.textContent=minutes>0?'Conferido. Turno de Caio: '+Math.floor(minutes/60)+'h'+String(minutes%60).padStart(2,'0')+'.':'1 pendência. Informe uma saída posterior às 09:00 para liberar a exportação.';
}
load.onclick=()=>{review.hidden=false;load.hidden=true;refresh();end.focus()};
end.oninput=refresh;
download.onclick=()=>{
  const minutes=duration();
  if(minutes<=0)return;
  const csv=['Data;Pessoa;Entrada;Saída;Minutos trabalhados','03/08/2026;Ana;08:00;12:00;240','03/08/2026;Caio;09:00;'+end.value+';'+minutes].join('\r\n');
  const url=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  const link=document.createElement('a');link.href=url;link.download='conferencia-ponto.csv';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
