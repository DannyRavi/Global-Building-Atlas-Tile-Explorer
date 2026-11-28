import { useState, type FormEvent } from 'react';

interface SearchBarProps {
  onSearch: (query: string) => void;
  error: string | null;
  disabled?: boolean;
}

export function SearchBar({ onSearch, error, disabled = false }: SearchBarProps) {
  const [query, setQuery] = useState('');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onSearch(query);
  };

  return (
    <form className="search-bar" role="search" onSubmit={handleSubmit}>
      <label className="sr-only" htmlFor="tile-search">
        Search by tile ID or coordinates
      </label>
      <input
        id="tile-search"
        className="search-input"
        type="text"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Tile ID or coordinates, e.g. e110_n50_e115_n45 or 50, 110"
        autoComplete="off"
        spellCheck={false}
        disabled={disabled}
      />
      <button type="submit" className="button button-primary" disabled={disabled}>
        Search
      </button>
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  );
}
