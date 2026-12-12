export default function Modal({ title, children, onClose }) {
  if (!children && !title) return null;
  return (
    <div
      className="modal-back"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose?.();
      }}
    >
      <div className="modal">
        {title ? <h3>{title}</h3> : null}
        {children}
      </div>
    </div>
  );
}
