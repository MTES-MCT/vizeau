export function radioSegment<T>(value: T, selected: T, onSelect: (value: T) => void) {
  return {
    nativeInputProps: {
      checked: value === selected,
      onChange: () => onSelect(value),
    },
  }
}
