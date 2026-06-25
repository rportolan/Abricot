"use client";

import { useState, useRef, useEffect } from "react";
import { ChevronDown, X, Search } from "lucide-react";
import { cn } from "@/lib/utils";

interface Option {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
  placeholder?: string;
  id: string;
  label?: string;
  /** Si fourni : appel externe (recherche API). Sinon : filtre local. */
  onSearch?: (query: string) => void;
  searchPlaceholder?: string;
}

export default function MultiSelect({
  options,
  value,
  onChange,
  placeholder = "Choisir...",
  id,
  label,
  onSearch,
  searchPlaceholder = "Rechercher...",
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Fermer au clic extérieur
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Focus sur l'input quand le dropdown s'ouvre
  useEffect(() => {
    if (open) setTimeout(() => searchRef.current?.focus(), 50);
    else setSearch("");
  }, [open]);

  const handleSearch = (q: string) => {
    setSearch(q);
    onSearch?.(q); // appel API si fourni
  };

  // Filtre local si pas de onSearch (ex: TaskModal avec membres déjà chargés)
  const visibleOptions = onSearch
    ? options
    : options.filter((o) =>
        o.label.toLowerCase().includes(search.toLowerCase())
      );

  const selected = options.filter((o) => value.includes(o.value));

  const toggle = (optValue: string) => {
    onChange(
      value.includes(optValue)
        ? value.filter((v) => v !== optValue)
        : [...value, optValue]
    );
  };

  const displayText =
    selected.length === 0
      ? placeholder
      : selected.length === 1
      ? selected[0].label
      : `${selected.length} collaborateurs`;

  return (
    <div className="flex flex-col gap-1.5" ref={ref}>
      {label && (
        <label htmlFor={id} className="text-sm font-medium text-gray-700">
          {label}
        </label>
      )}
      <div className="relative">
        {/* Bouton trigger */}
        <button
          id={id}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          className={cn(
            "w-full flex items-center justify-between px-4 py-2.5 border bg-white text-sm transition-colors",
            "focus:outline-none",
            open
              ? "rounded-t-lg border-orange-400 border-b-0"
              : "rounded-lg border-gray-200 hover:border-gray-300",
            selected.length === 0 ? "text-gray-400" : "text-gray-900"
          )}
        >
          <span>{displayText}</span>
          <ChevronDown
            size={16}
            aria-hidden="true"
            className={cn("text-gray-400 transition-transform", open && "rotate-180")}
          />
        </button>

        {/* Dropdown */}
        {open && (
          <div className="absolute z-20 w-full -mt-px bg-white border border-orange-400 rounded-b-xl shadow-lg overflow-hidden">
            {/* Champ de recherche intégré */}
            <div className="p-2 border-b border-gray-100">
              <div className="relative">
                <Search
                  size={14}
                  aria-hidden="true"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={search}
                  onChange={(e) => handleSearch(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-400 bg-gray-50"
                  aria-label="Rechercher"
                />
              </div>
            </div>

            {/* Liste des options avec checkboxes */}
            <ul
              role="listbox"
              aria-multiselectable="true"
              aria-label={label}
              className="max-h-48 overflow-y-auto py-1"
            >
              {visibleOptions.length === 0 ? (
                <li className="px-4 py-3 text-sm text-gray-400 text-center">
                  {onSearch && search.trim().length < 2
                    ? "Tapez au moins 2 caractères pour rechercher"
                    : "Aucun utilisateur trouvé"}
                </li>
              ) : (
                visibleOptions.map((opt) => {
                  const isSelected = value.includes(opt.value);
                  return (
                    <li
                      key={opt.value}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => toggle(opt.value)}
                      className={cn(
                        "px-4 py-2.5 text-sm cursor-pointer flex items-center gap-3 transition-colors",
                        isSelected ? "bg-orange-50" : "hover:bg-gray-50"
                      )}
                    >
                      {/* Checkbox visuelle */}
                      <span
                        aria-hidden="true"
                        className={cn(
                          "w-4 h-4 rounded border-2 flex-shrink-0 flex items-center justify-center transition-colors",
                          isSelected
                            ? "bg-[#c85500] border-[#c85500]"
                            : "border-gray-300 bg-white"
                        )}
                      >
                        {isSelected && (
                          <svg viewBox="0 0 10 8" className="w-2.5 h-2 fill-none">
                            <path
                              d="M1 4l2.5 2.5L9 1"
                              stroke="white"
                              strokeWidth="1.8"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        )}
                      </span>
                      <span className="flex-1">{opt.label}</span>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Tags des éléments sélectionnés */}
      {selected.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-1" aria-label="Sélectionnés">
          {selected.map((opt) => (
            <span
              key={opt.value}
              className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-700 text-xs font-medium px-2.5 py-1 rounded-full"
            >
              {opt.label}
              <button
                type="button"
                onClick={() => toggle(opt.value)}
                aria-label={`Retirer ${opt.label}`}
                className="hover:text-orange-900 focus-visible:outline-none rounded-full"
              >
                <X size={11} aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
