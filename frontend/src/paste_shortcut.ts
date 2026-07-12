export interface PasteShortcutEvent {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
}

export function isPasteShortcut(event: PasteShortcutEvent): boolean {
  return (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "v";
}
