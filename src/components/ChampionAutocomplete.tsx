import { useMemo, useState, type KeyboardEvent } from 'react';
import { GAMEPLAY_CONFIG } from '../config/gameplay';
import { searchChampions } from '../data/datasetLoader';
import type { NormalizedChampion } from '../types/dataset';

export interface ChampionAutocompleteProps {
  onSelect: (champion: NormalizedChampion) => void;
  disabled?: boolean;
  placeholder?: string;
  label?: string;
}

export function ChampionAutocomplete({
  onSelect,
  disabled = false,
  placeholder = 'Type a champion name (e.g. Ahri, Lee Sin, Kai\'Sa)...',
  label = 'Champion Answer',
}: ChampionAutocompleteProps) {
  const [query, setQuery] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const suggestions = useMemo(
    () => searchChampions(query, GAMEPLAY_CONFIG.ui.maxAutocompleteSuggestions),
    [query],
  );

  const handleChoose = (champion: NormalizedChampion) => {
    onSelect(champion);
    setQuery(champion.name);
    setIsOpen(false);
    setHighlightedIndex(0);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) => (suggestions.length > 0 ? (prev + 1) % suggestions.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        suggestions.length > 0 ? (prev - 1 + suggestions.length) % suggestions.length : 0,
      );
    } else if (event.key === 'Enter' && isOpen && suggestions[highlightedIndex]) {
      event.preventDefault();
      handleChoose(suggestions[highlightedIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
    }
  };

  return (
    <div className="autocomplete-wrap">
      <label
        htmlFor="champion-autocomplete-input"
        style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '0.35rem' }}
      >
        {label}
      </label>
      <input
        id="champion-autocomplete-input"
        type="text"
        className="input"
        value={query}
        disabled={disabled}
        placeholder={placeholder}
        autoComplete="off"
        role="combobox"
        aria-expanded={isOpen}
        aria-autocomplete="list"
        aria-controls="champion-autocomplete-listbox"
        onFocus={() => setIsOpen(true)}
        onBlur={() => {
          setTimeout(() => setIsOpen(false), 150);
        }}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
          setHighlightedIndex(0);
        }}
        onKeyDown={handleKeyDown}
      />

      {isOpen && suggestions.length > 0 && (
        <ul
          id="champion-autocomplete-listbox"
          role="listbox"
          className="autocomplete-list"
        >
          {suggestions.map((champ, index) => (
            <li
              key={champ.id}
              role="option"
              aria-selected={index === highlightedIndex}
              className={`autocomplete-item ${index === highlightedIndex ? 'highlighted' : ''}`}
              onMouseDown={(e) => {
                e.preventDefault();
                handleChoose(champ);
              }}
            >
              <img
                src={champ.portraitUrl}
                alt={champ.name}
                className="autocomplete-portrait"
                loading="lazy"
              />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.92rem' }}>{champ.name}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                  {champ.title} · {champ.tags.join(', ')}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
