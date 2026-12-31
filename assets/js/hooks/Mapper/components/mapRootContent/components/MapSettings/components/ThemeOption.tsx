type ThemeOptionProps = { label: string; value: string } | null | undefined;

export const renderThemeOption = (option: ThemeOptionProps) =>
  option ? (
    <span className="flex items-center gap-2">
      <span className={`theme-swatch-${option.value} inline-block h-3 w-7 shrink-0 rounded-sm`} />
      {option.label}
    </span>
  ) : null;
