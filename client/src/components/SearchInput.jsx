import { Search } from 'lucide-react';

/** Ô tìm kiếm không dấu (đã xử lý ở tầng lọc) */
export default function SearchInput({ value, onChange, placeholder = 'Tìm kiếm...', className = '' }) {
  return (
    <div className={`search-box ${className}`}>
      <Search size={16} />
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
      />
    </div>
  );
}
