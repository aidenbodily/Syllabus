import mammoth from 'mammoth';

// Parse untrusted DOCX off the UI thread. Only plain text leaves this worker.
self.onmessage = async ({ data }) => {
  try {
    const result = await mammoth.extractRawText({ arrayBuffer: data });
    self.postMessage({ text: result.value.slice(0, 100000) });
  } catch {
    self.postMessage({ error: 'Could not read the DOCX file. Try exporting it again.' });
  }
};
