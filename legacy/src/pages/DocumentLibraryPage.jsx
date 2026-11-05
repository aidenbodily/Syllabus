import { useRef, useState } from 'react';
import DocumentCard from '../components/DocumentCard.jsx';
import uploadIconPath from './images/upload.png';

// This is a remake of the index.html in react kinda, still a work in progress.

// Files are kept in React state for now. This gives the team a working UI
// without pretending that files are already saved to Firebase.
function DocumentLibraryPage() {
  const [documents, setDocuments] = useState([]);
  const uploadInput = useRef(null);

  function openFilePicker() {
    uploadInput.current?.click();
  }

  function formatFileSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;

    const units = ['KB', 'MB', 'GB'];
    let size = bytes;
    let unitIndex = -1;

    do {
      size /= 1024;
      unitIndex += 1;
    } while (size >= 1024 && unitIndex < units.length - 1);

    return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[unitIndex]}`;
  }

  function getFileType(file) {
    return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
      ? 'PDF document'
      : 'Word document';
  }

  function addFiles(event) {
    const newFiles = Array.from(event.target.files, (file) => ({
      id: `${file.name}-${file.size}-${file.lastModified}`,
      name: file.name,
      sizeLabel: formatFileSize(file.size),
      typeLabel: getFileType(file),
    }));

    setDocuments((currentDocuments) => {
      const currentIds = new Set(currentDocuments.map((document) => document.id));
      const uniqueNewFiles = newFiles.filter((file) => !currentIds.has(file.id));
      return [...currentDocuments, ...uniqueNewFiles];
    });

    // Clearing the input allows the user to select the same file again after
    // removing it from the list.
    event.target.value = '';
  }

  function removeFile(fileId) {
    setDocuments((currentDocuments) => currentDocuments.filter((file) => file.id !== fileId));
  }

  const documentCount = `${documents.length} ${documents.length === 1 ? 'file' : 'files'}`;

  return (
    <main className="page-shell">
      <section className="page-intro" aria-labelledby="page-title">
        <div>
          <p className="eyebrow">Document library</p>
          <h1 id="page-title">Your resumes</h1>
          <p className="intro-copy">
            Keep the materials you use most close at hand for every application.
          </p>
        </div>

        <button className="upload-button" type="button" onClick={openFilePicker}>
          <img src={uploadIconPath} alt="" />
          <span>Upload resume</span>
        </button>
      </section>

      <section className="resume-panel" aria-labelledby="resume-heading">
        <div className="section-heading">
          <div>
            <h2 id="resume-heading">Saved resumes</h2>
            <p>Your uploaded documents will appear here.</p>
          </div>
          <span className="resume-count">{documentCount}</span>
        </div>

        {documents.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon" aria-hidden="true">
              <img src={uploadIconPath} alt="" />
            </div>
            <h3>No resumes yet</h3>
            <p>Upload a resume to start building your application toolkit.</p>
            <button className="secondary-button" type="button" onClick={openFilePicker}>
              Upload your first resume
            </button>
          </div>
        ) : (
          <div className="resume-list" aria-live="polite">
            {documents.map((file) => (
              <DocumentCard
                key={file.id}
                file={file}
                onRemove={() => removeFile(file.id)}
              />
            ))}
          </div>
        )}
      </section>

      {/* The input stays visually hidden; both visible buttons open it. */}
      <input
        ref={uploadInput}
        className="visually-hidden"
        type="file"
        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        multiple
        onChange={addFiles}
      />
    </main>
  );
}

export default DocumentLibraryPage;
