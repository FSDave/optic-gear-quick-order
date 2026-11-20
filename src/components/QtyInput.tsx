import { useEffect, useState } from "react";

/** Number field for typing a quantity directly; 0 or empty removes the item. */
export function QtyInput({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  const [text, setText] = useState(String(value));
  useEffect(() => setText(String(value)), [value]);
  const commit = () => {
    const n = Math.max(0, Math.floor(Number(text) || 0));
    if (n !== value) onChange(n); else setText(String(value));
  };
  return (
    <input
      type="number" inputMode="numeric" min={0} aria-label="כמות" value={text}
      onChange={(e) => setText(e.target.value)} onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
      onFocus={(e) => e.target.select()}
      className="h-8 w-14 rounded-md border bg-background text-center font-bold [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
    />
  );
}
