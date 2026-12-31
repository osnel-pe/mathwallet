// Retrato en capas. Todas las piezas se dibujan en el mismo espacio de 400 × 400.
const skins = {
  blanco: ['#fff0e1','#ffcfad','#ea956b','#b06350','#fc927e','#9c443d'],
  trigueno:['#ffe1b1','#eab17d','#c57543','#914833','#e77667','#843b39'],
  verde:['#d3ffbf','#91e595','#4ab681','#30846a','#59c8a2','#35755b']
}
const eyes = {miel:'#cf8722',azul:'#2391e2',jade:'#1cb997',cafe:'#865033',violeta:'#9156d7'}
const hair = {
  despeinado:['#b37a4c','#774637','#40283c','#251e33'],
  raya:['#876143','#453137','#261e2c','#171321'],
  fade:['#6d637c','#372c44','#20182a','#100e1f'],
  rizo:['#805341','#56362b','#352030','#19162c'],
  fleco:['#f1ca6d','#b26b33','#803e29','#482330'],
  plata:['#fff7fd','#bab1d9','#736996','#322a46'],
  bob:['#e5a551','#a34f2e','#733033','#361e31'],
  coleta:['#646188','#28243d','#1e1935','#151021'],
  ondas:['#d99a6c','#91422f','#512037','#2f1932'],
  afro:['#8f5b43','#543331','#362232','#1c162e'],
  rosa:['#ffe2f9','#f694c6','#aa497f','#702761']
}
export function paint(ctx,model,look,zoom='portrait') {
  if(!ctx)return
  const c=ctx
  c.save()
  c.clearRect(0,0,c.canvas.width,c.canvas.height)
  const scale=c.canvas.width/400
  c.scale(scale,scale)
  const female=model==='M', h=look.pelo, worn=h==='despeinado'&&look.ropa==='basica'
  const [light,skin,shade,deep,blush,lip]=skins[look.piel]||skins.blanco
  const [shine,mid,dark,shadow]=hair[h]||hair.despeinado
  function stops(g,colors){colors.forEach((x,i)=>g.addColorStop(i/(colors.length-1),x));return g}
  const grad=(x,y,x2,y2,...colors)=>stops(c.createLinearGradient(x,y,x2,y2),colors)
  const radial=(x,y,r,...colors)=>stops(c.createRadialGradient(x,y,0,x,y,r),colors)
  function draw(p,fill,stroke,width=1){
    if(fill){c.fillStyle=fill;c.fill(p)}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
  }
  const path=(d,f,s,w)=>draw(new Path2D(d),f,s,w)
  const dot=(x,y,r,f,sy=r,st,w)=>{
    const p=new Path2D();p.ellipse(x,y,r,sy,0,0,Math.PI*2);draw(p,f,st,w)
  }
  const line=(d,s,w=2)=>path(d,null,s,w)
  const mirror=fn=>{fn(1);c.save();c.translate(400,0);c.scale(-1,1);fn(-1);c.restore()}
  c.lineCap='round';c.lineJoin='round'
  if(zoom==='ropa'||zoom==='cuello'){c.translate(-115,-253);c.scale(1.58,1.58)}
  else if(zoom==='pelo'){c.translate(-51,-10);c.scale(1.25,1.25)}
  else if(zoom==='ojos'){c.translate(-228,-161);c.scale(2.14,2.14)}
  else if(zoom==='aretes'){c.translate(-115,-527);c.scale(3.65,3.65)}
  const gold=grad(170,305,232,359,'#9a4b13','#ffe082','#fffbd7','#eaa231','#804017','#ffd467')
  const silver=grad(129,297,245,353,'#b6bee3','#fcfbff','#888bb7','#f1f4ff')
  const hairBase=grad(104,65,298,187,mid,dark,shadow)
  if(female){
    if(h==='coleta'){
      dot(246,89,59,hairBase,67)
      path('M241 40Q317 10 335 90T308 240Q308 169 277 147Z',hairBase)
      line('M265 40Q325 50 317 131',shine+'65',6)
      dot(254,73,30,gold,24)
    }
    if(h==='ondas'||h==='rosa'||h==='afro'){
      mirror(()=>path('M218 85Q96 31 81 152C68 194 43 205 65 238S40 279 54 329Q74 366 48 372Q118 395 159 331L188 202Z',hairBase))
    }
    if(h==='afro'){
      for(let i=0;i<16;i++){
        const a=i*Math.PI/15;dot(200+Math.cos(a)*115,135-Math.sin(a)*91,27,radial(195+Math.cos(a)*115,124-Math.sin(a)*91,32,mid,dark,shadow))
      }
    }
    if(h==='bob'||h==='despeinado')path('M83 276Q66 222 78 145Q80 55 199 48Q306 54 318 148L320 277Q285 310 81 294Z',hairBase)
  }
  path('M101 179Q77 48 198 42Q309 41 302 178L281 232H117Z',hairBase)
  path('M156 222L152 277Q145 288 117 297L149 348H249L284 292Q248 285 245 274L244 219Z',
    grad(200,240,208,325,deep,shade,skin,light))
  path('M156 249Q202 301 245 244L245 270Q204 299 154 279Z',deep+'80')
  const outfit=look.ropa
  const wardrobe={
    basica:['#b8b7b2','#908e91','#595969'], marin:['#fffdf9','#efebea','#97a2bd'],
    polo:['#53b69b','#13785d','#073832'],denim:['#7fbeec','#457ab6','#18366d'],
    bomber:['#a38af0','#57389b','#251344'],cuero:['#7c7686','#36354c','#181323'],
    abrigo:['#f8d19b','#b87a43','#683620'],sastre:['#4f5b79','#24263d','#111329'],
    blazer:['#fff8f0','#f0d7d5','#c4929e'],hoodie:['#ff6d7f','#cc214f','#701245']
  }
  const [fabric,body,side]=wardrobe[outfit]
  const cloth=grad(20,308,386,405,fabric,body,side,body,side)
  const shirt='M17 408C32 312 43 317 140 282Q170 323 200 324Q237 324 259 282C356 317 369 315 384 408Z'
  const formal=['sastre','blazer','abrigo','denim','cuero','bomber'].includes(outfit)
  path(shirt,cloth)
  mirror(()=>{
    path('M17 410Q32 326 82 306Q91 379 87 415Z',grad(20,347,95,372,side+'00',side+'90'))
    line('M43 329Q57 320 118 298',fabric+'9b',4)
    line('M90 347Q103 370 100 408',side+'80',3)
  })
  if(outfit==='marin'){
    c.save();c.clip(new Path2D(shirt))
    for(let i=0;i<7;i++){c.fillStyle='#143658';c.fillRect(20,298+i*19,360,7)}
    c.restore()
  }
  if(outfit==='basica'){
    path('M76 344L104 337L108 368L82 369Z','#787a7f','#dfddc9',1.5)
    for(let i=0;i<5;i++)line('M'+(80+i*5)+' 344l3 8','#c7c8c4',1.5)
    line('M128 287Q201 384 272 287',side,9)
    line('M129 284Q202 371 271 284',fabric,3)
  }
  if(outfit==='hoodie'){
    path('M83 317Q102 244 150 274L195 326L243 274Q300 259 315 319L271 339L203 349L107 331Z',grad(110,278,265,344,fabric,body,side))
    mirror(()=>{line('M151 319Q135 356 151 402',side,8);line('M153 318Q137 355 153 402','#fff1da',4)})
  }
  if(outfit==='polo'){
    path('M179 301L220 303L213 400L184 400Z',side)
    mirror(()=>path('M152 272L194 316L129 341L111 290Z',grad(137,288,175,334,fabric,body,side)))
    dot(200,348,5,'#fff9da');dot(201,370,5,'#fff9da')
  }
  if(formal){
    const suit=['sastre','blazer','abrigo'].includes(outfit)
    path('M129 286L197 319L265 283L274 410H124Z',suit?grad(116,302,265,408,'#fff','#ebe6ec','#b3b4c8'):grad(200,308,200,400,'#eeeafa','#afaac4'))
    if(suit)mirror(()=>path('M148 265L200 316L157 344L127 294Z',grad(135,280,168,312,'#fffdff','#e6e3ec','#c7bfcf')))
    if(outfit==='bomber'){
      mirror(()=>{
        path('M128 275L162 314L163 407L128 407L125 325L104 290Z',grad(105,280,165,320,'#202236','#09091b','#3e355c'))
        line('M122 284L151 319L152 405','#80ffde',5)
        line('M143 275L167 318L167 409','#efbc4c',3)
        path('M34 362L34 340L96 314L129 328Z','#f9f6ed')
      })
      path('M70 361L119 344L131 352L82 375Z','#16e3b6')
    }else if(outfit==='denim'){
      mirror(()=>{
        path('M141 265L175 322L100 342L108 288Z',grad(101,264,158,340,fabric,body,side))
        line('M107 295L104 339L163 324','#ffca7b',2)
        line('M164 340V411',side,5)
        dot(139,365,5,gold)
        line('M64 352H112L97 371L68 368',side,4)
      })
    }else{
      mirror(()=>{
        path('M147 272L198 402L103 324L124 303L88 301L114 281Z',grad(98,291,186,379,fabric,body,side),side,1.5)
        line('M114 282L92 299L125 299',fabric,2)
        line('M146 278L195 399',fabric+'85',2)
      })
      if(suit){
        path('M257 369L290 362L306 369L271 380Z','#f3dfd7')
        line('M254 375L309 367',side,6)
        dot(117,350,5,gold)
      }else{
        line('M116 329L195 398',silver,5)
        dot(108,312,7,silver)
        line('M253 368L304 356',silver,5)
      }
    }
  }
  const accessory=look.cuello
  if(accessory==='corbata'){
    const silk=grad(178,337,220,351,'#a5274d','#6a1234','#410f32')
    path('M190 327L210 327L220 404H180Z',silk)
    path('M184 310L200 303L216 310L208 331H192Z',silk)
    line('M185 365L212 355M181 391L216 378','#f7c384',3)
    dot(200,351,4,gold)
    if(!formal)mirror(()=>path('M148 274L192 311L168 339L124 292Z','#faf8ff','#b9aec0'))
  }
  if(accessory==='mono'){
    mirror(()=>path('M200 312Q153 284 154 312L155 338Q171 345 200 318Z',grad(156,307,193,325,'#707393','#242139','#101020')))
    dot(200,317,10,gold,12)
  }
  function chain(d,colour,width){
    line(d,'#37203490',width+2)
    line(d,colour,width)
    c.setLineDash([1,width*.92]);line(d,'#fffde2',width*.65);c.setLineDash([])
  }
  if(['plataf','dorado','doble','perlas'].includes(accessory)){
    const mat=accessory==='plataf'?silver:gold
    const d='M158 277Q151 335 200 342Q248 339 241 277'
    if(accessory==='perlas'){
      for(let i=0;i<=24;i++){
        const t=Math.PI*i/24,x=200+Math.cos(t)*43,y=280+Math.sin(t)*57
        dot(x,y,5.9,radial(x-1,y-3,9,'#fff','#f9e8de','#8e819c'))
      }
    }else chain(d,mat,accessory==='plataf'?4:8)
    if(accessory==='doble'){
      chain('M157 277C123 389 231 415 247 283',gold,8)
      dot(200,368,19,gold,19,'#ffe08d',1.2)
      dot(200,368,14,'#a36524')
      path('M189 376V359H193L200 367L207 359H211V376H207V366L200 373L193 366V376Z','#fff2a1')
    }
  }
  // Orejas, contorno, facciones y joyería.
  mirror(()=>{
    dot(105,181,20,grad(90,167,117,189,skin,shade,deep),28)
    path('M110 190Q85 179 101 164Q110 160 114 174',deep+'77')
    line('M96 177Q94 161 107 164',light+'80',3)
  })
  const jaw=female?'Q270 237 224 264Q200 280 176 264Q128 237 113 191':'Q276 241 237 264Q200 279 163 263Q118 241 113 191'
  const face='M112 194Q102 75 202 68Q301 75 288 193'+jaw+'Z'
  path(face,radial(171,145,151,light,skin,skin,shade,deep))
  c.save()
  c.clip(new Path2D(face))
  mirror(()=>{
    dot(141,205,36,radial(141,205,35,blush+'90',blush+'00'),25)
    dot(155,193,30,radial(157,189,31,light+'c8',light+'00'),12)
    path('M117 186Q98 134 130 104L136 123Z',deep+'45')
    if(worn){
      line('M125 158Q148 141 175 154',deep+'32',4)
      line('M141 201Q149 206 173 201',deep+'27',2)
      for(let i=0;i<4;i++)dot(137+i*7,203+(i%2)*4,1.8,deep+'88')
    }
  })
  c.restore()
  const iris=eyes[look.ojos]
  mirror(()=>{
    const brow=female?'M128 153Q152 127 181 147Q152 142 128 153Z':'M126 151Q149 134 179 144Q183 151 177 154Q147 143 126 158Z'
    path(worn?'M124 152Q146 146 176 136L179 146Q139 161 124 152Z':brow,shadow)
    const lid=worn?'M130 175Q159 166 182 176Q173 197 153 195Q139 193 130 175Z':
      'M128 176Q153 144 182 177Q173 197 155 197Q140 196 128 176Z'
    dot(155,179,31,radial(154,177,29,deep+'93',deep+'00'),21)
    path(lid,grad(155,159,155,196,'#c3aab4','#ffffff','#f7f4ed'))
    c.save();c.clip(new Path2D(lid))
    dot(156,178,16,grad(156,163,156,195,'#242035',iris,iris,'#fff2c6'),17,'#473042',1.5)
    dot(156,176,9,'#160f26',10)
    dot(150,171,4.5,'#fff');dot(162,182,2.2,'#fff9dc')
    c.restore()
    line(worn?'M128 174Q155 167 181 176':'M128 175Q151 146 182 176',shadow,female?5:3.5)
    if(female&&!worn){
      path('M142 163Q125 169 116 159Q118 174 130 178Z',shadow)
      line('M133 170Q124 163 123 155',shadow,2.4)
    }
    line('M157 198Q171 197 177 188',deep+'50',1.8)
  })
  path('M193 190Q202 191 209 206L199 211Q187 209 189 205Z',grad(192,192,205,211,skin+'00',shade+'c4',deep))
  dot(196,204,5,light+'de',3)
  line('M190 208Q199 214 208 208',deep,1.8)
  if(worn){
    line('M179 235Q200 224 220 233',lip,3)
  }else{
    path('M172 227Q190 225 200 228Q213 225 228 227Q204 254 172 227Z',female?lip:blush)
    path('M172 227Q198 230 228 227Q205 249 172 227Z','#7b3435')
    path('M179 228Q200 230 222 228Q200 241 179 228Z','#fff8ef')
    line('M192 243Q199 245 208 243',light,2.6)
  }
  if(female&&look.aretes!=='nada'){
    mirror(()=>{
      const e=look.aretes
      dot(104,201,5,gold,5,'#fff6bb',1)
      if(e==='punto')dot(104,203,9,radial(101,199,11,'#fff','#a6d5ff','#b484cc'),9,silver,2)
      if(e==='aros')dot(102,223,13,null,19,gold,6)
      if(e==='gota'){
        line('M104 202V217',gold,4)
        path('M104 214L117 235L104 246L91 235Z',grad(92,217,117,242,'#c7ffff','#76ddfa','#074687','#fff'),gold,2)
      }
      if(e==='estrella')path('M104 208L110 219L123 221L112 231L114 244L104 239L93 244L96 231L86 221L98 219Z',gold,'#fff5d0',1.5)
    })
  }
  const fringe=grad(147,42,216,150,mid,dark,shadow)
  const glint=shine+'8c'
  const curl=(x,y,r)=>{
    dot(x,y,r,radial(x-r*.33,y-r*.6,r*1.65,mid,dark,shadow))
    dot(x-r*.29,y-r*.53,r*.39,shine+'2e',r*.18)
  }
  if(h==='despeinado'){
    path('M100 149Q78 113 90 76L65 68Q110 47 122 50L116 24Q171 45 176 50L194 12L217 43L253 25L250 54Q317 45 308 95L325 94L301 119L294 169L268 104L243 137L224 104L195 139L185 106L141 124L142 104Z',fringe)
    line('M115 79L164 74L158 57M204 53L201 89L249 68',glint,5)
    if(female)mirror(()=>path('M101 119L117 144L105 190L101 284L71 254L78 181Z',hairBase))
  }
  if(h==='raya'||h==='plata'||h==='fleco'){
    path('M105 159Q86 95 117 67Q132 45 164 54Q190 21 254 23Q296 30 305 77L284 157L269 99Q210 125 161 86Q142 124 118 127Z',fringe)
    path('M157 87Q173 28 276 34Q228 91 158 95Z',grad(170,48,267,88,mid,shine,mid,dark))
    line('M176 84Q220 39 260 43M185 90Q236 63 277 55',glint,4)
    line('M104 122Q111 73 144 67',glint,5)
    if(h==='fleco')path('M127 104Q179 15 278 58Q244 79 261 144Q214 124 175 101L188 147Q148 140 127 104Z',fringe)
  }
  if(h==='rizo'||h==='fade'||h==='afro'){
    mirror(()=>{
      path('M100 167L91 123L111 79L142 82L118 132L115 163Z',grad(101,108,107,166,dark,shadow,shade))
      if(h==='fade')line('M101 129L126 96',light+'9a',3)
    })
    for(let i=0;i<10;i++){
      const a=Math.PI*i/9
      curl(200+Math.cos(a)*83,104-Math.sin(a)*(h==='fade'?44:65),h==='fade'?23:32)
    }
    for(let i=0;i<6;i++)curl(131+28*i,h==='fade'?91:81+9*Math.cos(i),h==='fade'?20:30)
  }
  if(h==='coleta'){
    path('M106 149L91 129Q95 39 199 47Q309 44 308 136L291 160L272 117Q248 80 199 87Q140 85 124 127Z',fringe)
    mirror(()=>{
      line('M111 123Q118 78 174 64',glint,6)
      path('M186 76Q160 120 127 131L148 105L125 119Q130 88 186 76Z',hairBase)
      line('M120 112Q100 142 117 164',dark,5)
    })
  }
  if(h==='bob'||h==='ondas'||h==='rosa'){
    path('M102 177Q68 77 156 48Q283 13 310 130L289 170Q273 107 218 102L174 80Q143 126 108 142Z',fringe)
    path('M170 81Q213 17 276 74Q253 86 216 90L293 142Q218 105 170 81Z',grad(175,67,255,138,mid,shine,mid,dark))
    line('M217 67Q244 70 274 98',glint,4)
    mirror(()=>{
      if(h==='bob'){
        path('M105 109Q65 178 92 273Q103 291 138 263Q108 235 106 199Q74 163 110 128Z',grad(80,205,140,213,shadow,mid,dark))
        line('M89 166Q91 230 101 244',glint,3)
      }else{
        path('M116 132Q80 133 85 205Q101 238 78 273C66 297 103 305 86 355Q137 330 106 303Q127 276 111 236Q85 221 90 177Z',grad(72,254,123,239,mid,shadow,mid,dark))
        line('M87 222Q113 244 88 287',glint,4)
      }
    })
  }
  if(h==='afro')mirror(()=>{for(let i=0;i<4;i++)curl(84+i*3,138+i*35,20)})
  c.restore()
}
