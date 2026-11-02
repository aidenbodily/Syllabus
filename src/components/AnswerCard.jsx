import Icon from './Icon.jsx';

// Answer actions are supplied by the page; this component has no storage logic.
export default function AnswerCard({ answer, onCopy, onEdit, onDelete }) {
  return (
    <article className="panel answer-panel">
      <span className="category-label">{answer.category}</span>
      <h2>{answer.question}</h2>
      <p>{answer.answer}</p>
      <div className="card-actions">
        <button type="button" className="text-button" onClick={onCopy}>
          Copy answer
          <Icon name="arrow" size={16} />
        </button>
        <button type="button" className="text-button" onClick={onEdit}>
          Edit<span className="sr-only"> {answer.question}</span>
        </button>
        <button type="button" className="text-button danger-button" onClick={onDelete}>
          Delete<span className="sr-only"> {answer.question}</span>
        </button>
      </div>
    </article>
  );
}
