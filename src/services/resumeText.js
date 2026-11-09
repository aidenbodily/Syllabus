const MAX_BYTES = 10 * 1024 * 1024;

async function readBytes(resume, signal) {
  if (resume.file instanceof Blob) {
    if (resume.file.size > MAX_BYTES)
      throw new Error('Resume matching supports files up to 10 MB.');
    const bytes = await resume.file.arrayBuffer();
    signal.throwIfAborted();
    return bytes;
  }
  if (!resume.url) throw new Error('This resume has no file. Upload a PDF or DOCX in Resumes.');
  const url = new URL(resume.url);
  const storage =
    url.protocol === 'https:' &&
    ['firebasestorage.googleapis.com', 'storage.googleapis.com'].includes(url.hostname);
  if ((!storage && url.origin !== window.location.origin) || url.username || url.password)
    throw new Error('This resume does not have a supported file link. Upload it again.');
  let response;
  try {
    response = await fetch(url.href, { signal, credentials: 'omit', redirect: 'error' });
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Could not download this resume. Check your connection and retry.');
  }
  if (!response.ok || !response.body)
    throw new Error('Could not download this resume. Check file access and retry.');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BYTES) {
        await reader.cancel();
        throw new Error('Resume matching supports files up to 10 MB.');
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return bytes.buffer;
}
async function pdfText(bytes, signal) {
  let pdfjs;
  let worker;
  try {
    [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist/build/pdf.mjs'),
      import('pdfjs-dist/build/pdf.worker.mjs?url'),
    ]);
  } catch (error) {
    if (signal.aborted) throw error;
    throw new Error('Could not load the PDF reader. Refresh the page and try again.');
  }
  signal.throwIfAborted();
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({
    data: new Uint8Array(bytes),
    disableFontFace: true,
    useSystemFonts: true,
  });
  const cancel = () => {
    void task.destroy().catch(() => {});
  };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const pdf = await task.promise;
    if (pdf.numPages > 20) throw new Error('Resume matching supports PDFs up to 20 pages.');
    const chunks = [];
    let size = 0;
    for (let page = 1; page <= pdf.numPages && size < 100000; page++) {
      signal.throwIfAborted();
      const content = await (await pdf.getPage(page)).getTextContent();
      const text = content.items.map((item) => item.str || '').join(' ');
      chunks.push(text);
      size += text.length;
    }
    return chunks.join('\n').slice(0, 100000);
  } catch (error) {
    if (signal.aborted || error.message === 'Resume matching supports PDFs up to 20 pages.')
      throw error;
    throw new Error('Could not read the PDF. Use an unlocked PDF with selectable text.');
  } finally {
    signal.removeEventListener('abort', cancel);
    await task.destroy().catch(() => {});
  }
}
function docxText(bytes, signal) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./resumeDocx.worker.js', import.meta.url), {
      type: 'module',
    });
    const timeout = setTimeout(
      () => finish(new Error('Reading this DOCX took too long. Try a simpler file.')),
      15000,
    );
    function finish(error, text) {
      clearTimeout(timeout);
      signal.removeEventListener('abort', cancel);
      worker.terminate();
      if (error) reject(error);
      else resolve(text);
    }
    const cancel = () => finish(new DOMException('Cancelled', 'AbortError'));
    signal.addEventListener('abort', cancel, { once: true });
    worker.onmessage = ({ data }) => finish(data.error ? new Error(data.error) : null, data.text);
    worker.onerror = () =>
      finish(new Error('Could not read the DOCX file. Try exporting it again.'));
    worker.postMessage(bytes, [bytes]);
  });
}
export async function readUploadedResume(resume, signal) {
  const reading = AbortSignal.any([signal, AbortSignal.timeout(20000)]);
  const extension = (resume.originalName || resume.name || '').split('.').pop().toLowerCase();
  if (!['pdf', 'docx'].includes(extension))
    throw new Error('Automatic matching supports PDF and DOCX. Upload one of those formats.');
  let text;
  try {
    const bytes = await readBytes(resume, reading);
    reading.throwIfAborted();
    text = extension === 'pdf' ? await pdfText(bytes, reading) : await docxText(bytes, reading);
  } catch (error) {
    if (reading.aborted && !signal.aborted)
      throw new Error('Reading this resume took too long. Try a simpler file.');
    throw error;
  }
  if (!text.trim())
    throw new Error('No readable text found. Upload a PDF with selectable text or a DOCX file.');
  return text;
}
