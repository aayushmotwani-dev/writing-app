/** Number wheels like those in a tape recorder. Each digit rolls into place. */
export default function Counter({ value, digits = 5, label }: { value: number; digits?: number; label: string }) {
  const text = String(Math.max(0, Math.min(value, 10 ** digits - 1))).padStart(digits, "0");
  return (
    <span className="counter" role="img" aria-label={`${label}: ${value.toLocaleString("en-US")}`}>
      {[...text].map((digit, i) => (
        <span key={i}>
          <i style={{ transform: `translateY(-${Number(digit) * 10}%)` }}>
            {Array.from({ length: 10 }, (_, n) => <b key={n}>{n}</b>)}
          </i>
        </span>
      ))}
    </span>
  );
}
