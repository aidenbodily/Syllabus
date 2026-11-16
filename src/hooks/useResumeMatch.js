import { useEffect, useState } from 'react';
import { extractSkills, skillLabels } from '../../shared/jobMatch.js';
import { readUploadedResume } from '../services/resumeText.js';

export function useResumeMatch(documents) {
  const [selection, setSelection] = useState(null);
  const [analysis, setAnalysis] = useState({ key: null, skills: [], loading: false, error: '' });
  const available = documents.filter((document) => document.file || document.url);
  const defaultId = available.find((document) => document.isDefault)?.id || available[0]?.id || '';
  const selectedId =
    selection === ''
      ? ''
      : available.some((document) => document.id === selection)
        ? selection
        : defaultId;
  const selected = available.find((document) => document.id === selectedId);
  const id = selected?.id;
  const file = selected?.file;
  const url = selected?.url;
  const name = selected?.originalName || selected?.name;
  const key = selected ? `${id}:${url || ''}:${name}` : '';
  useEffect(() => {
    const controller = new AbortController();
    if (!id) {
      setAnalysis({ key: '', skills: [], loading: false, error: '' });
      return () => controller.abort();
    }
    setAnalysis({ key, skills: [], loading: true, error: '' });
    void readUploadedResume({ id, file, url, originalName: name }, controller.signal)
      .then((text) => {
        if (!controller.signal.aborted)
          setAnalysis({ key, skills: extractSkills(text).slice(0, 60), loading: false, error: '' });
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setAnalysis({ key, skills: [], loading: false, error: error.message });
      });
    return () => controller.abort();
  }, [id, file, url, name, key]);
  const current =
    analysis.key === key ? analysis : { skills: [], loading: Boolean(selected), error: '' };
  return {
    documents: available,
    selectedId,
    selectedName: selected?.name || '',
    select: setSelection,
    skills: current.skills,
    labels: skillLabels(current.skills),
    loading: current.loading,
    error: current.error,
  };
}
