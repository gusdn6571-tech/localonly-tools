import { useEffect } from "react";

/**
 * A file dropped outside a drop target makes the browser open it in place of the page,
 * which would throw away whatever the tool was holding. This ignores those stray drops.
 */
export function useDropGuard(): void {
  useEffect(() => {
    const block = (event: DragEvent) => {
      if (event.dataTransfer && Array.from(event.dataTransfer.types).includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => {
      window.removeEventListener("dragover", block);
      window.removeEventListener("drop", block);
    };
  }, []);
}
