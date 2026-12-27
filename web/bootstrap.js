;(()=>{
 const config=window.photoAlbum
 window.albumId='seasonal-'+config.id
 window.albumTitle=config.title
 window.letter=config.intro||config.title
 window.memories=config.photos
 // Resolve when src is set. An asynchronous request superseded by another
 // navigation resolves to false and must not decode the newer image.
 window.albumImage??=async(img,path)=>{img.src=path;return true}
 window.cancelAlbumImage??=img=>img.removeAttribute('src')
 document.title=config.title
 document.querySelector('h1').textContent=config.title
 document.querySelector('#paper h2').textContent=config.title
 document.querySelector('#lock').hidden=Boolean(window.demoMode)
 if(!window.demoMode){
  window.addEventListener('pageshow',e=>{if(e.persisted)location.replace('/')})
  window.addEventListener('pagehide',()=>{document.documentElement.style.visibility='hidden'})
 }
})()
