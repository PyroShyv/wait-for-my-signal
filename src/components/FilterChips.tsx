import { Button } from "@/components/ui/button";

/** Botões de filtro em pílula; `options` é uma lista de [valor, rótulo]. */
export function FilterChips<K extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly (readonly [K, string])[];
  value: K;
  onChange: (value: K) => void;
}) {
  return (
    <>
      {options.map(([k, label]) => (
        <Button
          key={k}
          variant={value === k ? "default" : "outline"}
          size="sm"
          className="rounded-full"
          onClick={() => onChange(k)}
        >
          {label}
        </Button>
      ))}
    </>
  );
}
