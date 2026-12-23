// Un worker por foto. El navegador carga el motor local solo al pedir lectura.
importScripts("tesseract-core-lstm.js");
self.onmessage=async ({data:image})=>{
  try {
    const [core,response]=await Promise.all([TesseractCore(),fetch("eng.traineddata.gz")]);
    if (!response.ok) throw Error();
    const raw=await response.arrayBuffer();
    // Algunos servidores ya descomprimen .gz al transferirlo.
    const model=new Uint8Array(raw)[0]===31 ?
      await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer() : raw;
    core.FS.writeFile("eng.traineddata",new Uint8Array(model));
    core.FS.writeFile("/input",new Uint8Array(image));
    const api=new core.TessBaseAPI();
    if (api.Init(null,"eng",1,null)!==0) throw Error();
    api.SetVariable("tessedit_pageseg_mode","11"); // Texto disperso: etiquetas y capturas
    if (api.SetImageFile(1,0)===1 || api.Recognize(null)<0) throw Error();
    const text=api.GetUTF8Text().slice(0,5000);
    api.End();
    self.postMessage({text});
  } catch {
    self.postMessage({error:true});
  }
};
