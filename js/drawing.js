// Files stay in this tab. Only the rendered PNG is retained after decoding.
(() => {
  'use strict';
  let current=null,photo=null,url='',png=null,revision=0,busy=false;
  const unsupported='Не получилось открыть изображение. Попробуй JPG, PNG или WebP.';
  const toast=message=>document.dispatchEvent(new CustomEvent('artgames:toast',{detail:message}));
  function clearPhoto(){revision++;if(url)URL.revokeObjectURL(url);url='';png=null;photo=null;busy=false;}
  function complete(){ArtGames.storage.completeDrawing(current.id);if(current.date)ArtGames.storage.completeDay(current.date);}
  function render(){
    const host=document.querySelector('#drawing-preview');if(!host||!current)return;
    host.innerHTML=url?`<article class="drawing-card" aria-label="Карточка результата"><img src="${url}" alt="Карточка ${current.title.replace(/[&<>"']/g,'')} с твоим рисунком и заданием"></article><div class="result-actions"><button class="button dark" data-photo="download">↓ Скачать карточку</button><button class="button" data-photo="share">Поделиться</button></div><div class="photo-actions"><button class="button" data-photo="replace">Заменить</button><button class="button" data-photo="remove">Удалить</button></div>`:'';
    document.querySelector('.upload-control').hidden=!!url;
    document.querySelector('.photo-status').textContent=url?'✓ Рисунок добавлен':'';
  }
  function download(){if(!png)return;const link=document.createElement('a');link.href=url;link.download='mari4rty-art-games.png';link.click();toast('Карточка готова');}
  async function share(){
    if(!png||busy)return;
    const file=new File([png],'mari4rty-art-games.png',{type:'image/png'});
    let supportsFiles=false;try{supportsFiles=!!navigator.canShare?.({files:[file]});}catch{/* Download fallback. */}
    if(supportsFiles&&navigator.share){busy=true;try{await navigator.share({files:[file],title:ArtGames.config.name,text:current.text});return;}catch(error){if(error.name==='AbortError')return;}finally{busy=false;}}
    download();
  }
  ArtGames.drawing={
    reset(task,id){clearPhoto();current=task?{...task,id}:null;},
    model:()=>current?{...current,file:photo}:null,
    export:()=>png,
    markup:()=>`<section class="drawing-section" aria-label="Твой рисунок"><button class="button drawn-button" data-photo="choose">📷 Я нарисовал(а)</button><div class="upload-intro"><h3>Готово? Покажи 👀</h3><p>Добавь фото рисунка — соберём карточку с твоим результатом.</p></div><div class="upload-control"><input id="drawing-file" class="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp" aria-label="Выбрать рисунок" aria-describedby="upload-note"><label class="button upload-label" for="drawing-file">＋ Добавить рисунок</label><small id="upload-note">Фото останется только у тебя</small></div><p class="photo-status" role="status"></p><div id="drawing-preview"></div></section>`
  };
  document.addEventListener('click',event=>{
    const action=event.target.closest('[data-photo]')?.dataset.photo;if(!action||!current)return;
    if(action==='download'){download();return;}if(action==='share'){void share();return;}
    if(action==='remove'){clearPhoto();render();document.querySelector('#drawing-file').value='';document.querySelector('[data-photo="choose"]').focus();toast('Рисунок удалён');return;}
    if(action==='choose')complete();document.querySelector('#drawing-file').click();
  });
  document.addEventListener('change',async event=>{
    if(event.target.id!=='drawing-file'||!current)return;
    const file=event.target.files[0];if(!file)return;const pending=++revision,status=document.querySelector('.photo-status');
    if(!/^image\/(jpeg|png|webp)$/.test(file.type)){toast(unsupported);status.textContent=unsupported;event.target.value='';return;}
    if(file.size>20*1024*1024){toast('Фото слишком большое. Выбери файл до 20 МБ.');event.target.value='';return;}
    status.textContent='Собираем карточку…';let bitmap;
    try{
      // Asynchronous browser decoding/resizing applies EXIF orientation.
      bitmap=await createImageBitmap(file,{imageOrientation:'from-image',resizeWidth:1600,resizeQuality:'high'});
      if(pending!==revision)return;
      const blob=await ArtGames.resultCard.render(current,bitmap);if(pending!==revision)return;
      if(url)URL.revokeObjectURL(url);png=blob;url=URL.createObjectURL(blob);photo={name:file.name,type:file.type};complete();render();
      document.querySelector('.drawing-card').scrollIntoView({block:'start',behavior:'auto'});toast('Карточка готова');
    }catch{if(pending===revision){status.textContent=unsupported;toast(unsupported);event.target.value='';}}
    finally{bitmap?.close();}
  });
})();
