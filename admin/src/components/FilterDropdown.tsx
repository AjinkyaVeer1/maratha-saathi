import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

interface FilterDropdownProps {
  label: string;
  options: readonly string[];
  value: string;
  onChange: (value: string) => void;
  minWidth?: number;
}

export function FilterDropdown({
  label,
  options,
  value,
  onChange,
  minWidth = 122,
}: FilterDropdownProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handleOutside = (event: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const displayText = value || label;

  return (
    <div
      className="ms-dropdown"
      ref={rootRef}
      style={{ minWidth }}
    >
      <button
        type="button"
        className={`ms-dropdown-trigger${open ? " ms-dropdown-trigger-open" : ""}${value ? " ms-dropdown-trigger-selected" : ""}`}
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span className="ms-dropdown-value">{displayText}</span>
        <ChevronDown
          size={14}
          className={`ms-dropdown-chevron${open ? " ms-dropdown-chevron-open" : ""}`}
        />
      </button>

      {open ? (
        <div className="ms-dropdown-menu" role="listbox" aria-label={label}>
          <button
            type="button"
            role="option"
            aria-selected={value === ""}
            className={`ms-dropdown-option ms-dropdown-option-header${value === "" ? " ms-dropdown-option-active" : ""}`}
            onClick={() => {
              onChange("");
              setOpen(false);
            }}
          >
            {label}
          </button>
          {options.map((option) => {
            const selected = value === option;
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                className={`ms-dropdown-option${selected ? " ms-dropdown-option-active" : ""}`}
                onClick={() => {
                  onChange(option);
                  setOpen(false);
                }}
              >
                {option}
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}