/* Stream a frozen view to a ZIP64 mosaic or render one of its PNGs.
   Both paths sample the same film coordinates, including the filter bleed. */
(function () {
  'use strict';

  function plan(k,frame) {
    if (k<4 || k>(frame.maxK||4096) || k%4!==0) return null;
    const [fullWidth,fullHeight]=frame.landscape?[960*k,540*k]:[540*k,960*k];
    // Steps of 256 align even the seventh mip of half-resolution bloom.
    const [w,h]=frame.landscape?[3072,2048]:[2048,3072];
    const cols=Math.ceil(fullWidth/w), rows=Math.ceil(fullHeight/h);
    const digits=Math.max(2,String(Math.max(cols,rows)).length);
    const id=n=>String(n+1).padStart(digits,'0');
    const name=i=>'chip-'+id(Math.floor(i/cols))+'-'+id(i%cols)+'.png';
    function tile(i) {
      const x=i%cols*w, y=Math.floor(i/cols)*h;
      return {x,y,width:Math.min(w,fullWidth-x),height:Math.min(h,fullHeight-y)};
    }
    return {k,fullWidth,fullHeight,w,h,cols,rows,count:cols*rows,name,tile};
  }

  // Only store the CRC and length per entry (about 11 MB at 4096K).
  // Reconstruct names and offsets in order when streaming the directory.
  function archive(file,grid,signal) {
    const table=new Uint32Array(256);
    for (let i=0;i<256;i++) {
      let c=i;
      for (let j=0;j<8;j++) c=(c>>>1)^((c&1)?0xedb88320:0);
      table[i]=c;
    }
    const count=grid.count+1, limit=0xffffffff;
    const crc=new Uint32Array(count), sizes=new Uint32Array(count);
    const encoder=new TextEncoder();
    const name=i=>i===0?'README.txt':grid.name(i-1);
    function header(i,path,offset,central) {
      // PNGs are stored as-is. A tile fits in 32 bits even when its offset
      // needs a ZIP64 extended information field in the central directory.
      const large=offset>=limit;
      const start=central?46:30, bias=central?2:0;
      const extra=start+path.length;
      const entry=new DataView(new ArrayBuffer(extra+(central && large?12:0)));
      entry.setUint32(0,central?0x02014b50:0x04034b50,true);
      entry.setUint16(4+bias,large?45:20,true);
      entry.setUint16(12+bias,33,true); // DOS date, 1980-01-01
      entry.setUint32(14+bias,crc[i],true);
      entry.setUint32(18+bias,sizes[i],true);
      entry.setUint32(22+bias,sizes[i],true);
      entry.setUint16(26+bias,path.length,true);
      new Uint8Array(entry.buffer,start).set(path);
      if (central) {
        entry.setUint16(4,45,true);
        entry.setUint32(42,large?limit:offset,true);
        if (large) {
          entry.setUint16(30,12,true);
          entry.setUint16(extra,1,true);
          entry.setUint16(extra+2,8,true);
          entry.setBigUint64(extra+4,BigInt(offset),true);
        }
      }
      return entry.buffer;
    }
    let offset=0;
    async function add(i,data) {
      let c=limit;
      for (let j=0;j<data.length;j++) c=table[(c^data[j])&255]^(c>>>8);
      crc[i]=~c;
      sizes[i]=data.length;
      const local=header(i,encoder.encode(name(i)),offset,false);
      await file.write(local);
      await file.write(data);
      offset+=local.byteLength+data.length;
    }
    async function finish() {
      let position=0, size=0;
      const batch=[];
      for (let i=0;i<count;i++) {
        const path=encoder.encode(name(i));
        const entry=header(i,path,position,true);
        batch.push(entry);
        size+=entry.byteLength;
        position+=30+path.length+sizes[i];
        if (batch.length===1024 || i===count-1) {
          signal.throwIfAborted();
          await file.write(new Blob(batch));
          batch.length=0;
        }
      }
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
      end.setUint16(84,Math.min(count,65535),true);
      end.setUint16(86,Math.min(count,65535),true);
      end.setUint32(88,size,true);
      end.setUint32(92,Math.min(offset,limit),true);
      await file.write(end.buffer);
    }
    return {add,finish};
  }

  async function save(frame,grid,index,signal,onProgress) {
    const {fullWidth,fullHeight,w,h,cols,rows,k}=grid;
    const single=index!==null, total=single?1:grid.count;
    const handle=await window.showSaveFilePicker({
      suggestedName:'processor-'+k+'K'+(single?'-'+grid.name(index):'.zip'),
      types:[single?{description:'PNG tile',accept:{'image/png':['.png']}}
        :{description:'PNG mosaic',accept:{'application/zip':['.zip']}}]
    });
    signal.throwIfAborted();
    const canvas=document.createElement('canvas');
    const crop=document.createElement('canvas');
    const ctx=crop.getContext('2d',{alpha:false});
    if (!ctx) throw Error('Cannot encode tiles');
    const file=await handle.createWritable();
    let renderer;
    try {
      signal.throwIfAborted();
      const zip=single?null:archive(file,grid,signal);
      if (zip) {
        const info=`Processor | ${fullWidth} x ${fullHeight} pixels
Lay out ${cols} columns and ${rows} rows with no gaps or scaling.
Each chip-ROW-COLUMN.png starts at the top left of a ${w} x ${h} cell.
Rows run down and columns run right from ${grid.name(0)}.
Edge tiles are cropped to the image bounds.
`;
        await zip.add(0,new TextEncoder().encode(info));
      }
      onProgress(0,total);
      signal.throwIfAborted();
      renderer=frame.create(canvas);
      for (let i=0;i<total;i++) {
        signal.throwIfAborted();
        const {x,y,width,height}=grid.tile(index??i);
        const pad=384;
        if (crop.width!==width) crop.width=width;
        if (crop.height!==height) crop.height=height;
        const area={x:x-pad,y:y-pad,width:w+2*pad,height:h+2*pad,fullWidth,fullHeight};
        if (!renderer?.draw(frame.pose,area)) throw Error('Could not render tile');
        // Read before yielding, while the WebGL drawing buffer is valid.
        ctx.drawImage(canvas,pad,pad,width,height,0,0,width,height);
        const blob=await new Promise(resolve=>crop.toBlob(resolve,'image/png'));
        if (!blob) throw Error('Could not encode PNG');
        signal.throwIfAborted();
        if (zip) await zip.add(i+1,new Uint8Array(await blob.arrayBuffer()));
        else await file.write(blob);
        onProgress(i+1,total);
      }
      signal.throwIfAborted();
      if (zip) await zip.finish();
      signal.throwIfAborted();
      await file.close();
    } catch (error) {
      await file.abort().catch(()=>{});
      throw error;
    } finally {
      renderer?.dispose();
      crop.width=crop.height=1;
    }
  }

  // Budget four channels, compression overhead and per-tile metadata.
  function space(width,height,count) {
    const bytes=width*height*4.1+count*16384;
    if (bytes>=1e12) return Math.ceil(bytes/1e12)+' TB';
    if (bytes>=1e9) return Math.ceil(bytes/1e9)+' GB';
    return Math.ceil(bytes/1e6)+' MB';
  }

  window.ChipExport=function(stage,snapshot,resume) {
    const dialog=stage.querySelector('.chip-export');
    if (!window.showSaveFilePicker || !dialog.showModal) return;
    const get=selector=>dialog.querySelector(selector);
    const button=stage.querySelector('.chip-save');
    const start=get('.chip-start'), cancel=get('.chip-cancel');
    const meter=get('progress'), status=get('[role=status]');
    const options=get('.chip-options'), k=get('#chip-k'), single=get('#chip-single');
    const row=get('#chip-row'), col=get('#chip-col'), ack=get('#chip-ack');
    const coords=get('.chip-coordinates'), warning=get('.chip-confirm');
    const dimensions=get('.chip-dimensions'), estimate=get('.chip-estimate');
    const format=n=>n.toLocaleString('en-US');
    let frame, job;

    function preview() {
      const grid=plan(k.valueAsNumber,frame);
      const confirm=grid && !single.checked && grid.k>80;
      start.disabled=true;
      start.textContent=single.checked?'Save PNG':'Save ZIP';
      coords.hidden=!single.checked;
      warning.hidden=!confirm;
      if (!grid) {
        dimensions.textContent='Choose a multiple of 4 from 4K to '+k.max+'K.';
        estimate.textContent='';
        return;
      }
      const {fullWidth,fullHeight,cols,rows,count}=grid;
      dimensions.textContent=format(fullWidth)+' × '+format(fullHeight)+' px';
      row.max=rows;
      col.max=cols;
      const layout=format(rows)+' rows × '+format(cols)+' columns';
      let index=null;
      if (single.checked) {
        const r=row.valueAsNumber, c=col.valueAsNumber;
        if (!Number.isInteger(r) || r<1 || r>rows || !Number.isInteger(c) || c<1 || c>cols) {
          estimate.textContent='Choose a tile within '+layout+'.';
          return;
        }
        index=(r-1)*cols+c-1;
        const {width,height}=grid.tile(index);
        estimate.textContent=layout+' · '+format(width)+' × '+format(height)+' px · Up to '+space(width,height,1);
      } else {
        const disk=space(fullWidth,fullHeight,count);
        estimate.textContent=format(count)+' tiles ('+layout+') · Up to '+disk;
        if (confirm) {
          get('.chip-confirm span').textContent='I understand the ZIP may need '+disk+' and take hours or days to render.';
          if (!ack.checked) return;
        }
      }
      start.disabled=false;
      return {grid,index};
    }

    button.hidden=false;
    button.addEventListener('click',()=>{
      frame=snapshot();
      k.max=frame.maxK||4096;
      k.value=Math.min(Number(k.defaultValue)||80,Number(k.max));
      single.checked=ack.checked=false;
      row.value=col.value=1;
      start.hidden=false;
      meter.hidden=true;
      status.textContent='';
      cancel.textContent='Cancel';
      preview();
      dialog.showModal();
    });
    options.addEventListener('input',event=>{
      if (event.target!==ack) ack.checked=false;
      status.textContent='';
      meter.hidden=true;
      preview();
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
      const selection=preview();
      if (!selection) return;
      const {grid,index}=selection;
      job=new AbortController();
      options.disabled=start.hidden=true;
      cancel.textContent='Cancel';
      status.textContent='';
      try {
        await save(frame,grid,index,job.signal,(done,total)=>{
          meter.hidden=false;
          meter.max=total;
          meter.value=done;
          if (done===total) status.textContent='Finishing file…';
          else if (done<10 || done%10===0) status.textContent='Rendered '+format(done)+' of '+format(total)+' tiles';
        });
        status.textContent=index===null?'Saved the '+grid.k+'K archive.':'Saved the PNG tile.';
        cancel.textContent='Close';
      } catch (error) {
        if (error.name==='AbortError') dialog.close();
        else {
          meter.hidden=true;
          status.textContent='Export failed. Check available disk space and graphics memory, then retry.';
          console.warn('Processor export failed',error);
        }
      } finally {
        job=null;
        ack.checked=options.disabled=start.hidden=false;
        if (dialog.open) preview();
      }
    });
  };
})();
