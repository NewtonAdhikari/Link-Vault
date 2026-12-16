export default function CategoryFilter({ categories, active, onChange }) {
  const options = ['all', ...categories];

  return (
    <div className="chip-row" role="group" aria-label="Filter by category">
      {options.map((option) => (
        <button
          key={option}
          className={`chip${active === option ? ' active' : ''}`}
          onClick={() => onChange(option)}
        >
          {option === 'all' ? 'All categories' : option}
        </button>
      ))}
    </div>
  );
}
