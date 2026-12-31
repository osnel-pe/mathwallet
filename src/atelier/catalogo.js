// Identificadores persistentes. El catálogo SQL se genera desde estas mismas filas.
export const groups = {
  ropa: 'Ropa', pelo: 'Cabello', piel: 'Piel', ojos: 'Ojos',
  cuello: 'Accesorios', aretes: 'Aretes'
}
export const items = [
  ['ropa','basica','Camiseta usada',0],
  ['ropa','marin','Camiseta Marin',2],
  ['ropa','polo','Polo Riviera',3],
  ['ropa','denim','Chamarra denim',4],
  ['ropa','bomber','Bomber Neon',4],
  ['ropa','cuero','Chamarra de piel',5],
  ['ropa','abrigo','Abrigo camel',5],
  ['ropa','sastre','Traje Étoile',5],
  ['ropa','blazer','Blazer de seda',4],
  ['ropa','hoodie','Sudadera urbana',3],
  ['pelo','despeinado','Despeinado',0],
  ['pelo','raya','Raya clásica',2,'H'],
  ['pelo','fade','Degradado',3,'H'],
  ['pelo','fleco','Fleco libre',2,'H'],
  ['pelo','rizo','Rizos altos',4,'H'],
  ['pelo','plata','Plata',5,'H'],
  ['pelo','bob','Bob parisino',2,'M'],
  ['pelo','coleta','Coleta alta',3,'M'],
  ['pelo','ondas','Ondas',4,'M'],
  ['pelo','afro','Rizos largos',4,'M'],
  ['pelo','rosa','Rosa pastel',5,'M'],
  ['piel','blanco','Blanco',0],
  ['piel','trigueno','Trigueñito',0],
  ['piel','verde','Verde',0],
  ['ojos','miel','Miel',0],
  ['ojos','azul','Azul',0],
  ['ojos','jade','Jade',0],
  ['ojos','cafe','Café',0],
  ['ojos','violeta','Violeta',0],
  ['cuello','nada','Sin accesorio',0],
  ['cuello','corbata','Corbata de seda',3],
  ['cuello','mono','Moño de gala',3],
  ['cuello','plataf','Cadena de plata',2],
  ['cuello','dorado','Cadena de oro',4],
  ['cuello','doble','Doble cadena',5],
  ['cuello','perlas','Perlas',4],
  ['aretes','nada','Sin aretes',0,'M'],
  ['aretes','punto','Brillantes',2,'M'],
  ['aretes','aros','Aros de oro',3,'M'],
  ['aretes','gota','Gotas de cristal',4,'M'],
  ['aretes','estrella','Estrellas',5,'M']
].map(([group,id,label,price,model='*'])=>({group,id,label,price,model,key:group+':'+id}))

export function modelOf(sex) {
  const s=String(sex??'').trim().toUpperCase()
  if(['F','FEMENINO','FEMENINA','MUJER','NIÑA','FEMALE','M'].includes(s))return 'M'
  if(['H','HOMBRE','MASCULINO','MASCULINA','NIÑO','MALE','V','VARÓN','VARON'].includes(s))return 'H'
  return null
}
export function options(model,group){
  return items.filter(i=>i.group===group&&(i.model==='*'||i.model===model))
}
export function lookOf(model,look={}){
  return Object.fromEntries(Object.keys(groups).map(g=>{
    const choices=options(model,g)
    const item=choices.find(i=>i.id===look?.[g])||choices[0]
    return [g,item?.id||'nada']
  }))
}
export function basket(model,look,owned){
  return items.filter(i=>i.price&&look[i.group]===i.id&&(i.model==='*'||i.model===model)&&!owned.includes(i.key))
}
export function preset(model,style,current){
  const female=model==='M'
  const smart=style==='paris'
  return lookOf(model,{...current,ropa:smart?'sastre':'bomber',pelo:smart?(female?'ondas':'raya'):(female?'coleta':'fade'),
    cuello:smart?'corbata':'doble',aretes:female?(smart?'gota':'aros'):'nada'})
}
