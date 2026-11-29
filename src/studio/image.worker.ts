const worker = globalThis as typeof globalThis & {
  postMessage: (value: { id?: string; preview?: Blob; error?: string }) => void
}

worker.addEventListener('message',async ({data: file}:MessageEvent<Blob>)=>{
  try{
    const [hash,bitmap]=await Promise.all([crypto.subtle.digest('SHA-256',await file.arrayBuffer()),createImageBitmap(file)])
    try{
      const id=Array.from(new Uint8Array(hash),byte=>byte.toString(16).padStart(2,'0')).join('')
      const scale=Math.min(1,900/Math.max(bitmap.width,bitmap.height))
      const canvas=new OffscreenCanvas(Math.max(1,Math.round(bitmap.width*scale)),Math.max(1,Math.round(bitmap.height*scale)))
      const ctx=canvas.getContext('2d')
      if(!ctx)throw new Error('Image preview is unavailable.')
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height)
      const preview=await canvas.convertToBlob({type:'image/webp',quality:.86})
      worker.postMessage({id,preview})
    } finally {bitmap.close()}
  } catch {worker.postMessage({error:'This image could not be opened.'})}
})
