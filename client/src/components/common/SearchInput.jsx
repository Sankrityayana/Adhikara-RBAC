import { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import { useDebounce } from '../../hooks/useDebounce';
import './SearchInput.css';

function SearchInput({
  placeholder = 'Search...',
  value = '',
  onChange,
  delay = 300,
  id = 'search-input',
  className = '',
}) {
  const [localValue, setLocalValue] = useState(value);
  const debouncedValue = useDebounce(localValue, delay);

  useEffect(() => {
    onChange?.(debouncedValue);
  }, [debouncedValue]);

  useEffect(() => {
    setLocalValue(value);
  }, [value]);

  const handleClear = () => {
    setLocalValue('');
    onChange?.('');
  };

  return (
    <div className={`search-input-wrapper ${className}`}>
      <Search size={16} className="search-input__icon" />
      <input
        type="text"
        className="search-input__field"
        placeholder={placeholder}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        id={id}
      />
      {localValue && (
        <button
          className="search-input__clear"
          onClick={handleClear}
          id={`${id}-clear`}
          aria-label="Clear search"
        >
          <X size={14} />
        </button>
      )}
    </div>
  );
}

export default SearchInput;
