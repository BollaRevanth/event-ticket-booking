import { Search, SlidersHorizontal, X } from 'lucide-react';

const textFields = [
  { name: 'name', label: 'Event name', placeholder: 'Search by name' },
  { name: 'venue', label: 'Venue', placeholder: 'Search by venue' },
  { name: 'category', label: 'Category', placeholder: 'All categories', list: 'event-categories' },
];
const rangeFields = [
  { name: 'startDate', label: 'Start date', type: 'date' },
  { name: 'endDate', label: 'End date', type: 'date' },
  { name: 'minPrice', label: 'Min price', type: 'number', placeholder: '0.00', min: 0, step: '0.01' },
  { name: 'maxPrice', label: 'Max price', type: 'number', placeholder: 'Any price', min: 0, step: '0.01' },
];
const categories = ['Music', 'Comedy', 'Tech', 'Theater', 'Sports'];

export function eventQueryFrom(params) {
  const query = new URLSearchParams();
  for (const { name } of [...textFields, ...rangeFields]) {
    const value = params.get(name)?.trim();
    if (value) query.set(name, value);
  }
  return query.toString();
}

function FilterField({ field, params, onChange }) {
  const { label, name, ...inputProps } = field;
  return (
    <label className="grid min-w-0 gap-1.5 text-[0.8rem] font-bold" htmlFor={'filter-' + name}>
      {label}
      <input
        {...inputProps}
        className="filter-input"
        id={'filter-' + name}
        name={name}
        value={params.get(name) ?? ''}
        onChange={(event) => onChange(name, event.target.value)}
      />
    </label>
  );
}

export default function EventFilters({ params, category, onChange, onApply, onClear, onCategory }) {
  return (
    <form className="rounded-[1.5rem] border border-line bg-panel p-4 sm:p-6" aria-label="Event filters"
      onSubmit={(event) => { event.preventDefault(); onApply(); }} noValidate>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-display text-xl font-bold tracking-[-0.035em]">
          <SlidersHorizontal size={18} className="text-accent" aria-hidden="true" />
          Find an event
        </h2>
        <button className="focus-ring inline-flex items-center gap-1.5 rounded-md px-2 py-1.5 text-sm font-bold text-accent hover:underline"
          type="button" onClick={onClear}>
          <X size={15} aria-hidden="true" />
          Clear Filters
        </button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Quick categories">
        {['All', ...categories].map((label) => {
          const value = label === 'All' ? '' : label;
          const active = value.toLowerCase() === category.toLowerCase();
          return (
            <button key={label} type="button" aria-pressed={active} onClick={() => onCategory(value)}
              className={'focus-ring rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors ' +
                (active ? 'border-ink bg-ink text-white' : 'border-line bg-paper text-muted hover:border-accent hover:text-accent')}>
              {label}
            </button>
          );
        })}
      </div>
      <div className="grid gap-3 md:grid-cols-3">
        {textFields.map((field) => <FilterField key={field.name} field={field} params={params} onChange={onChange} />)}
        <datalist id="event-categories">
          {categories.map((category) => <option key={category} value={category} />)}
        </datalist>
      </div>
      <div className="mt-3 grid grid-cols-2 items-end gap-3 md:grid-cols-[repeat(4,minmax(0,1fr))_auto]">
        {rangeFields.map((field) => <FilterField key={field.name} field={field} params={params} onChange={onChange} />)}
        <button className="button button-primary col-span-2 min-h-10 md:col-span-1 md:px-5" type="submit">
          <Search size={17} aria-hidden="true" />
          Search
        </button>
      </div>
    </form>
  );
}
