import { useEffect, useState } from 'react';
import { IconClose, IconSearch } from './Icons.jsx';

export default function SearchBar({ onSearch, placeholder = 'Search by title or URL…' }) {
  const [value, setValue] = useState('');

  // Debounce: wait 300 ms after typing stops before hitting the API
  useEffect(() => {
    const timer = setTimeout(() => onSearch(value), 300);
    return () => clearTimeout(timer);
  }, [value, onSearch]);

  return (
    <div className="searchbar">
      <IconSearch width={16} height={16} />
      <input
        type="search"
        value={value}
        placeholder={placeholder}
        onChange={(event) => setValue(event.target.value)}
        aria-label="Search bookmarks"
      />
      {value && (
        <button className="icon-btn" aria-label="Clear search" onClick={() => setValue('')}>
          <IconClose width={14} height={14} />
        </button>
      )}
    </div>
  );
}
