import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { allowSound } from "./media";

interface Props {
  label: string;
  /** Shown on computers, where a picture can be dragged. */
  dropLabel?: string;
  disabled: boolean;
  onPhoto: (file: File) => void;
}

/** Choose a picture, drop it anywhere on the page, or paste it. */
export function PhotoButton({ label, dropLabel, disabled, onPhoto }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [isOver, setOver] = useState(false);
  const latest = useRef({ disabled, onPhoto });
  latest.current = { disabled, onPhoto };

  useEffect(() => {
    const hasFile = (data: DataTransfer | null) => data?.types.includes("Files") ?? false;
    const take = (data: DataTransfer | null) => {
      const file = data?.files[0];
      if (file && !latest.current.disabled) latest.current.onPhoto(file);
    };
    const over = (event: DragEvent) => {
      if (!hasFile(event.dataTransfer)) return;
      event.preventDefault(); // without this the browser leaves our page and opens the picture
      setOver(!latest.current.disabled);
    };
    const leave = (event: DragEvent) => {
      if (!event.relatedTarget) setOver(false);
    };
    const drop = (event: DragEvent) => {
      if (!hasFile(event.dataTransfer)) return;
      event.preventDefault();
      setOver(false);
      take(event.dataTransfer);
    };
    const paste = (event: ClipboardEvent) => {
      if (hasFile(event.clipboardData) && !event.clipboardData?.types.includes("text/plain")) take(event.clipboardData);
    };
    addEventListener("dragover", over);
    addEventListener("dragleave", leave);
    addEventListener("drop", drop);
    addEventListener("paste", paste);
    return () => {
      removeEventListener("dragover", over);
      removeEventListener("dragleave", leave);
      removeEventListener("drop", drop);
      removeEventListener("paste", paste);
    };
  }, []);

  return (
    <>
      <button
        type="button"
        className={dropLabel ? "plain drop" : "plain"}
        data-over={isOver || undefined}
        disabled={disabled}
        onClick={() => {
          allowSound();
          input.current?.click();
        }}
      >
        <Icon name="photo" />
        <span>
          {label}
          {dropLabel && <small>{dropLabel}</small>}
        </span>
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
