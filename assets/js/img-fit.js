/* CiViO — keep photos sharp and fully visible (safe progressive enhancement) */
(function(){
  'use strict';
  var SIZE=/-\d{2,4}x\d{2,4}(\.[a-z0-9]+)$/i;

  function hires(src){
    if(!/^https?:\/\//i.test(src)||!SIZE.test(src))return null;
    return src.replace(SIZE,'$1');           // WordPress original without -768x1024
  }
  function upgrade(img){
    var src=img.currentSrc||img.src, big=hires(src);
    if(!big)return;
    var t=new Image();
    t.onload=function(){
      if(t.naturalWidth>(img.naturalWidth||0)){img.src=big;}
    };
    t.src=big;                                // if it fails nothing changes
  }
  function orient(img,box){
    function mark(){
      if(!img.naturalWidth)return;
      box.classList.toggle('is-port',img.naturalHeight>img.naturalWidth*1.08);
    }
    if(img.complete)mark();else img.addEventListener('load',mark,{once:true});
  }
  function setBg(box,img){
    /* custom-property url() resolves against the stylesheet, so always use the absolute URL */
    var u=img.src||img.getAttribute('src'); if(!u)return;
    box.style.setProperty('--bg',"url('"+u.replace(/'/g,'%27')+"')");
  }
  function run(root){
    root.querySelectorAll('.ad-photo:not([data-fit])').forEach(function(box){
      var img=box.querySelector('img'); if(!img)return;
      box.setAttribute('data-fit','1');
      img.setAttribute('fetchpriority','high');
      setBg(box,img); orient(img,box); upgrade(img);
    });
    root.querySelectorAll('.act-thumb:not([data-fit])').forEach(function(box){
      var img=box.querySelector('img'); if(!img)return;
      box.setAttribute('data-fit','1'); setBg(box,img);
    });
    root.querySelectorAll('.ad-gallery figure:not([data-fit])').forEach(function(fig){
      var img=fig.querySelector('img'); if(!img)return;
      fig.setAttribute('data-fit','1');
      setBg(fig,img);
      if(img.complete)upgrade(img);else img.addEventListener('load',function(){upgrade(img)},{once:true});
    });
  }
  function start(){
    run(document);
    if('MutationObserver' in window){
      var pending=false;
      new MutationObserver(function(){
        if(pending)return; pending=true;
        requestAnimationFrame(function(){pending=false;run(document);});
      }).observe(document.body,{childList:true,subtree:true});
    }
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start);else start();
})();
