function toggleFaq(el){
    el.classList.toggle('open');
    const ans = el.nextElementSibling;
    // simple accordion open/close
    if(!ans) return;
    if(ans.style.display === 'block'){
      ans.style.display = 'none';
    } else {
      ans.style.display = 'block';
    }
  }

  // make the device-card slightly responsive to mouse motion for a 3D feeling
  (function(){
    const card = document.querySelector('.device-card');
    if(!card) return;
    let bounding = card.getBoundingClientRect();
    function handleMove(e){
      const cw = bounding.width;
      const ch = bounding.height;
      let x = (e.clientX - bounding.left) - cw/2;
      let y = (e.clientY - bounding.top) - ch/2;
      const rx = (-y / ch) * 6;
      const ry = (x / cw) * 6;
      card.style.transform = `rotateX(${rx}deg) rotateY(${ry - 6}deg) translateZ(40px)`;
    }
    function reset(){
      card.style.transform = 'rotateY(-6deg) translateZ(40px)';
    }
    window.addEventListener('mousemove', handleMove);
    window.addEventListener('resize', ()=>{ bounding = card.getBoundingClientRect(); });
    window.addEventListener('mouseout', reset);
  })();