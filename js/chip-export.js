/* Render one frozen view as an 80K mosaic. Only the current tile and
   the ZIP directory are kept in memory. The browser encodes each PNG. */
(function () {
  'use strict';

  // PNGs are already compressed. Store each as-is and use ZIP64 for the
  // offsets once the archive passes 4 GiB. Individual tiles fit in 32 bits.
  function archive(file) {
    const table=new Uint32Array(256);
    for (let i=0;i<256;i++) {
      let c=i;
      for (let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);
      table[i]=c;
    }
    const directory=[], encoder=new TextEncoder(), limit=0xffffffff;
    let offset=0;
    async function add(name,data) {
      const path=encoder.encode(name);
      let crc=limit;
      for (let i=0;i<data.length;i++) crc=table[(crc^data[i])&255]^(crc>>>8);
      const large=offset>=limit;
      const local=new DataView(new ArrayBuffer(30+path.length));
      local.setUint32(0,0x04034b50,true);
      local.setUint16(4,large?45:20,true);
      local.setUint16(12,33,true); // DOS date, 1980-01-01
      local.setUint32(14,~crc,true);
      local.setUint32(18,data.length,true);
      local.setUint32(22,data.length,true);
      local.setUint16(26,path.length,true);
      new Uint8Array(local.buffer,30).set(path);

      const extra=46+path.length;
      const entry=new DataView(new ArrayBuffer(extra+(large?12:0)));
      entry.setUint32(0,0x02014b50,true);
      entry.setUint16(4,45,true);
      new Uint8Array(entry.buffer,6).set(new Uint8Array(local.buffer,4,26));
      entry.setUint32(42,large?limit:offset,true);
      new Uint8Array(entry.buffer,46).set(path);
      if (large) {
        entry.setUint16(30,12,true);
        entry.setUint16(extra,1,true); // ZIP64 extended information
        entry.setUint16(extra+2,8,true);
        entry.setBigUint64(extra+4,BigInt(offset),true);
      }
      directory.push(entry.buffer);
      await file.write(local.buffer);
      await file.write(data);
      offset+=local.byteLength+data.length;
    }
    async function finish() {
      const size=directory.reduce((n,entry)=>n+entry.byteLength,0);
      const count=directory.length;
      // ZIP64 end record, its locator and the legacy end record.
      const end=new DataView(new ArrayBuffer(56+20+22));
      end.setUint32(0,0x06064b50,true);
      end.setBigUint64(4,44n,true);
      end.setUint16(12,45,true);
      end.setUint16(14,45,true);
      end.setBigUint64(24,BigInt(count),true);
      end.setBigUint64(32,BigInt(count),true);
      end.setBigUint64(40,BigInt(size),true);
      end.setBigUint64(48,BigInt(offset),true);
      end.setUint32(56,0x07064b50,true);
      end.setBigUint64(64,BigInt(offset+size),true);
      end.setUint32(72,1,true);
      end.setUint32(76,0x06054b50,true);
      end.setUint16(84,count,true);
      end.setUint16(86,count,true);
      end.setUint32(88,size,true);
      end.setUint32(92,Math.min(offset,limit),true);
      await file.write(new Blob([...directory,end]));
    }
    return {add,finish};
  }

  async function save({canvas,drawTile,onProgress,signal}) {
    const portrait=canvas.width<canvas.height;
    const [fullWidth,fullHeight]=portrait?[43200,76800]:[76800,43200];
    // Multiples of 256 align even the seventh mip of half-resolution bloom.
    // Overscan lets every filter sample beyond the visible tile edges.
    const [w,h]=portrait?[2048,3072]:[3072,2048], pad=384;
    const cols=Math.ceil(fullWidth/w), rows=Math.ceil(fullHeight/h);
    const id=n=>String(n+1).padStart(2,'0');
    signal.throwIfAborted();
    const handle=await window.showSaveFilePicker({
      suggestedName:'processor-80K.zip',
      types:[{description:'80K PNG tiles',accept:{'application/zip':['.zip']}}]
    });
    signal.throwIfAborted();
    const tile=document.createElement('canvas');
    const ctx=tile.getContext('2d',{alpha:false});
    if (!ctx) throw Error('Cannot encode tiles');
    const file=await handle.createWritable();
    try {
      const zip=archive(file);
      const info=`Processor | ${fullWidth} x ${fullHeight} pixels
Lay out ${cols} columns and ${rows} rows with no gaps or scaling.
Each chip-ROW-COLUMN.png starts at the top left of a ${w} x ${h} cell.
Rows run down and columns run right from chip-01-01.png.
Edge tiles are cropped to the image bounds.
`;
      await zip.add('README.txt',new TextEncoder().encode(info));
      onProgress(0,rows*cols);
      for (let r=0;r<rows;r++) for (let c=0;c<cols;c++) {
        signal.throwIfAborted();
        const x=c*w, y=r*h;
        const cw=Math.min(w,fullWidth-x), ch=Math.min(h,fullHeight-y);
        if (tile.width!==cw) tile.width=cw;
        if (tile.height!==ch) tile.height=ch;
        const ok=drawTile({x:x-pad,y:y-pad,width:w+2*pad,height:h+2*pad,fullWidth,fullHeight});
        if (ok===false) throw Error('Could not render tile');
        // Read before yielding, while the WebGL drawing buffer is valid.
        ctx.drawImage(canvas,pad,pad,cw,ch,0,0,cw,ch);
        const blob=await new Promise(resolve=>tile.toBlob(resolve,'image/png'));
        if (!blob) throw Error('Could not encode PNG');
        signal.throwIfAborted();
        await zip.add(`chip-${id(r)}-${id(c)}.png`,new Uint8Array(await blob.arrayBuffer()));
        onProgress(r*cols+c+1,rows*cols);
      }
      signal.throwIfAborted();
      await zip.finish();
      signal.throwIfAborted();
      await file.close();
    } catch (error) {
      await file.abort().catch(()=>{});
      throw error;
    } finally {
      tile.width=tile.height=1;
    }
  }
  // Freeze the selected view while the modal is open. Wait until a file
  // is selected before allocating a second renderer for the mosaic.
  window.ChipExport=function(stage,snapshot,resume) {
    const dialog=stage.querySelector('.chip-export');
    if (!window.showSaveFilePicker || !dialog.showModal) return;
    const button=stage.querySelector('.chip-save');
    const start=dialog.querySelector('.chip-start');
    const cancel=dialog.querySelector('.chip-cancel');
    const meter=dialog.querySelector('progress');
    const status=dialog.querySelector('[role=status]');
    let frame, job;
    button.hidden=false;
    button.addEventListener('click',()=>{
      frame=snapshot();
      dialog.querySelector('.chip-dimensions').textContent=frame.landscape
        ?'76,800 × 43,200 px':'43,200 × 76,800 px';
      start.hidden=false;
      cancel.textContent='Cancel';
      meter.hidden=true;
      status.textContent='';
      dialog.showModal();
    });
    dialog.addEventListener('close',()=>{ frame=null; resume(); });
    cancel.addEventListener('click',()=>job?job.abort():dialog.close());
    dialog.addEventListener('cancel',event=>{
      if (job) {
        event.preventDefault();
        job.abort();
      }
    });
    start.addEventListener('click',async()=>{
      if (job) return;
      job=new AbortController();
      start.hidden=true;
      const canvas=document.createElement('canvas');
      canvas.width=frame.landscape?2:1;
      canvas.height=frame.landscape?1:2;
      let renderer;
      try {
        await save({
          canvas,signal:job.signal,
          drawTile(tile) {
            renderer??=frame.create(canvas);
            return !!renderer && renderer.draw(frame.pose,tile);
          },
          onProgress(done,total) {
            meter.hidden=false;
            meter.max=total;
            meter.value=done;
            if (done%10===0) status.textContent='Rendered '+done+' of '+total+' tiles';
          }
        });
        status.textContent='Saved the 80K archive.';
        cancel.textContent='Close';
      } catch (error) {
        if (error.name==='AbortError') dialog.close();
        else {
          meter.hidden=true;
          status.textContent='Export failed. Check available disk space and graphics memory, then retry.';
          start.hidden=false;
          console.warn('Processor export failed',error);
        }
      } finally {
        renderer?.dispose();
        job=null;
      }
    });
  };
})();
