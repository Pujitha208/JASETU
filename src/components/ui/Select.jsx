export function Select({
  options = [],
  value,
  onChange,
  placeholder,
  className = '',
}) {
  return (
    <select
      value={value ?? ''}
      onChange={onChange}
      className={`w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 ${className}`}
    >
      {placeholder && (
        <option value="" disabled>
          {placeholder}
        </option>
      )}

      {options.map((option, index) => {
        const item =
          typeof option === 'string'
            ? { label: option, value: option }
            : option;

        return (
          <option key={item.value ?? index} value={item.value}>
            {item.label}
          </option>
        );
      })}
    </select>
  );
}

export default Select;