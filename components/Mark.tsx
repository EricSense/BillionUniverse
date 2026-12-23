export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 80 80" aria-hidden="true">
      <circle cx="40" cy="40" r="5.5" fill="#f4efe4" />
      <circle
        cx="40"
        cy="40"
        r="14"
        fill="none"
        stroke="#7ec8ff"
        strokeWidth="2.2"
        strokeDasharray="52 28"
        transform="rotate(200 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r="23"
        fill="none"
        stroke="#d7b56d"
        strokeWidth="2.4"
        strokeDasharray="88 40"
        transform="rotate(24 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r="32"
        fill="none"
        stroke="#7ec8ff"
        strokeWidth="2"
        strokeDasharray="120 60"
        transform="rotate(188 40 40)"
      />
    </svg>
  );
}
