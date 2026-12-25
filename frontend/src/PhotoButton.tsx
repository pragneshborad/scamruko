import { useRef } from "react";
import { allowSound } from "./media";

interface Props {
  label: string;
  disabled: boolean;
  onPhoto: (file: File) => void;
}

export function PhotoButton({ label, disabled, onPhoto }: Props) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="plain"
        disabled={disabled}
        onClick={() => {
          allowSound();
          input.current?.click();
        }}
      >
        {label}
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ""; // so the same photo can be chosen again
          if (file) onPhoto(file);
        }}
      />
    </>
  );
}
