// One renderer for preview, PNG download and file sharing.
(() => {
  'use strict';
  const width=1080,height=1350;
  function wrap(ctx,text,maxWidth){
    const lines=[];
    for(const paragraph of String(text).split('\n')){
      let line='';
      for(const word of paragraph.split(/\s+/).filter(Boolean)){
        if(ctx.measureText(line?`${line} ${word}`:word).width<=maxWidth){line=line?`${line} ${word}`:word;continue;}
        if(line)lines.push(line);line='';
        for(const letter of word){if(ctx.measureText(line+letter).width>maxWidth&&line){lines.push(line);line='';}line+=letter;}
      }
      lines.push(line);
    }
    return lines;
  }
  function crop(sw,sh,tw,th){const ratio=Math.max(tw/sw,th/sh),w=tw/ratio,h=th/ratio;return[(sw-w)/2,(sh-h)/2,w,h];}
  async function render(task,source){
    const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
    const ctx=canvas.getContext('2d'),ink='#22231f';
    ctx.fillStyle='#faf7ef';ctx.fillRect(0,0,width,height);ctx.strokeStyle='#d8d2c4';ctx.lineWidth=1;
    for(let y=28;y<height;y+=18){ctx.beginPath();ctx.moveTo(26,y);ctx.lineTo(36,y);ctx.stroke();}
    ctx.fillStyle=ink;ctx.font='900 54px Arial';ctx.fillText(ArtGames.config.cardBrand||'Mari4try',65,101,800);
    ctx.font='bold 19px Arial';ctx.fillText('A R T   G A M E S',68,135);
    ctx.save();ctx.translate(956,100);ctx.rotate(.14);ctx.strokeStyle=ink;ctx.lineWidth=4;
    for(let i=0;i<8;i++){ctx.rotate(Math.PI/4);ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(43,0);ctx.stroke();}ctx.restore();
    ctx.font='bold 37px Arial';ctx.fillText(task.title,65,198,950);
    const [headline,...parameters]=task.text.split('\n');
    ctx.font='bold 38px Arial';const headlineLines=wrap(ctx,headline,930),headlineHeight=headlineLines.length*48;
    let fontSize=29,lines;
    do{ctx.font=`${fontSize}px Arial`;lines=parameters.length?wrap(ctx,parameters.join('\n'),930):[];if(headlineHeight+12+lines.length*fontSize*1.3<=440)break;fontSize--;}while(fontSize>18);
    const lineHeight=fontSize*1.3,textHeight=headlineHeight+12+lines.length*lineHeight;
    const photoTop=231,textTop=Math.min(987,1213-textHeight),photoHeight=textTop-81-photoTop;
    if(photoHeight<290)throw new Error('Task is too long for the card');
    ctx.save();ctx.beginPath();ctx.rect(65,photoTop,950,photoHeight);ctx.clip();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    ctx.drawImage(source,...crop(source.width||source.naturalWidth,source.height||source.naturalHeight,950,photoHeight),65,photoTop,950,photoHeight);ctx.restore();
    ctx.save();ctx.translate(891,photoTop);ctx.rotate(.075);ctx.globalAlpha=.85;ctx.fillStyle='#d8c8f4';ctx.fillRect(-65,-14,130,30);ctx.restore();
    ctx.fillStyle=ink;ctx.font='bold 18px Arial';ctx.fillText('З А Д А Н И Е',65,textTop-29);
    ctx.font='bold 38px Arial';headlineLines.forEach((line,i)=>ctx.fillText(line,65,textTop+i*48));
    ctx.font=`${fontSize}px Arial`;lines.forEach((line,i)=>ctx.fillText(line,65,textTop+headlineHeight+8+i*lineHeight));
    ctx.strokeStyle='#b6b1a5';ctx.beginPath();ctx.moveTo(65,1252);ctx.lineTo(1015,1252);ctx.stroke();
    ctx.font='bold 21px Arial';ctx.fillText(ArtGames.config.cardFooter||'Mari4try · art games',65,1300,640);
    ctx.font='italic 23px Georgia';ctx.fillText('Рисуй странное.',820,1300,195);
    const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('PNG unavailable')),'image/png'));
    canvas.width=canvas.height=1;return blob;
  }
  ArtGames.resultCard={width,height,wrap,crop,render};
})();
