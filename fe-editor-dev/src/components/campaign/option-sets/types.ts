export interface OptionPageView {
  id: number;
  name: string;
  thumbnail?: string;
}

export interface OptionGroupActions {
  onToggleOption: (id: string, isSelected: boolean) => void;
  onTogglePage: (ids: readonly string[]) => void;
  onReorder: (activeId: string, overId: string) => void;
  onCopyOption: (id: string) => void;
  onRemoveOption: (id: string) => void;
  onCopySelected: (ids: ReadonlySet<string>) => void;
  onRequestRemove: (ids: ReadonlySet<string>) => void;
  onMarkRequired: (ids: ReadonlySet<string>) => void;
  onAddCondition: (ids: ReadonlySet<string>) => void;
  onGoToAdd: () => void;
  onOpenOption: (id: string) => void;
  onHoverOption: (id: string | null) => void;
}
