/* Explanations live with the project catalog. The renderer supplies the
   projected coordinates for the current part, including during manual orbit. */
(function () {
  'use strict';

  function build(parent, options, seek) {
    const steps = window.ProjectGuides[options.section + ':' + options.title];
    if (!steps) return null;
    const rail = document.createElement('div');
    rail.className = 'scene-steps';
    const entries = steps.map(([label, , , , detail], index) => {
      const item = document.createElement(seek ? 'button' : 'div');
      item.className = 'scene-step';
      const heading = document.createElement('strong');
      const number = document.createElement('span');
      number.textContent = index + 1;
      heading.append(number, label);
      item.append(heading);
      if (seek) {
        item.type = 'button';
        const text = document.createElement('span');
        text.className = 'step-detail';
        text.textContent = detail;
        item.append(text);
        item.addEventListener('click', () => seek(index));
      }
      const progress = document.createElement('i');
      item.append(progress);
      rail.append(item);
      return { item, progress };
    });
    parent.append(rail);
    let current = -1;
    function update(index, amount) {
      if (index !== current) {
        entries.forEach(({ item, progress }, i) => {
          item.toggleAttribute('data-active', i === index);
          if (seek) item.setAttribute('aria-pressed', String(i === index));
          progress.style.transform = 'scaleX(' + (i<index?1:0) + ')';
        });
        current = index;
      }
      entries[index].progress.style.transform = 'scaleX(' + amount.toFixed(3) + ')';
    }
    update(0,0);
    return { update, setAccent(color) { rail.style.setProperty('--accent', color); } };
  }

  function marker(ctx, label, beat, x, y, cssWidth, accent, pulse, uhd, fullscreen) {
    // Work in display pixels for legibility on phones. The leader and type
    // are rasterized at the full backing resolution of the animation.
    const scale = ctx.canvas.width / cssWidth;
    const height = ctx.canvas.height / scale;
    const clamp = (n,low,high) => Math.max(low,Math.min(high,n));
    const wide = cssWidth > 540;
    const withLabel = wide || (cssWidth >= 285 && !uhd);
    const size = wide ? clamp(cssWidth*.015,14,34) : 12;
    const r = size*.94;
    const px = clamp(x*cssWidth,7,cssWidth-7);
    const py = clamp(y*height,7,height-7);
    ctx.save();
    ctx.scale(scale,scale);
    ctx.font = '600 '+size+'px Inter, system-ui, sans-serif';
    const length = withLabel ? ctx.measureText(label).width + size * 1.02 : 0;
    const dx = clamp((px-cssWidth*.5)*.42,-size*3,size*3);
    const clearance = fullscreen ? 205 : uhd ? 0 : 68;
    const left = clamp(px + dx - length*.5,r+8,cssWidth-length-r-8-clearance);
    const pos = left + length*.5;
    const top = withLabel ? height*.095 : clamp(py-height*.175,r+7,height-r-7);
    const cy = Math.max(r+6,top);
    const bottom = py < cy ? cy-r : cy+r;
    const elbow = bottom+(py-bottom)*.45;
    ctx.lineJoin='round';
    ctx.beginPath();
    ctx.moveTo(pos,bottom);
    ctx.lineTo(pos,elbow);
    ctx.lineTo(px,py);
    ctx.strokeStyle = 'rgba(7,15,32,.8)';
    ctx.lineWidth = size*.22;
    ctx.stroke();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = size*.099;
    ctx.stroke();
    const dot = size*.285;
    ctx.beginPath();
    ctx.arc(px,py,dot*(1.2+2*(pulse*2%1)),0,Math.PI*2);
    ctx.strokeStyle = 'rgba(255,255,255,'+(.85*(1-pulse*2%1))+')';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(px,py,dot,0,Math.PI*2);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.strokeStyle='#091020';
    ctx.lineWidth=size*.16;
    ctx.stroke();
    ctx.strokeStyle='#fff';
    ctx.lineWidth=size*.085;
    ctx.stroke();
    if (withLabel) {
      ctx.fillStyle = '#0c142af5';
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(left-r,cy-r,length+2*r,2*r,r);
      else ctx.rect(left-r,cy-r,length+2*r,2*r);
      ctx.fill();
      ctx.lineWidth = size*.066;
      ctx.strokeStyle = '#ffffff8c';
      ctx.stroke();
      ctx.fillStyle='#fff';
      ctx.textBaseline='middle';
      ctx.textAlign='left';
      ctx.fillText(label,left+r+size*.28,cy+size*.025);
    }
    ctx.fillStyle = '#0f162a';
    ctx.beginPath();
    ctx.arc(left,cy,r,0,Math.PI*2);
    ctx.fill();
    ctx.fillStyle=accent;
    ctx.beginPath();
    ctx.arc(left,cy,r*.88,0,Math.PI*2);
    ctx.fill();
    ctx.textBaseline='middle';
    ctx.textAlign='center';
    ctx.fillStyle='#091020';
    ctx.fillText(beat+1,left,cy+size*.026);
    ctx.restore();
  }
  window.SceneGuide = { build, marker };
})();
