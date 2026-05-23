import { ArrowUp, ArrowDown, Minus } from 'lucide-react';
import './DataTable.css';

function DataTable({
  columns = [],
  data = [],
  loading = false,
  emptyMessage = 'No data found',
  emptyIcon = null,
  onSort = null,
  sortBy = '',
  sortOrder = 'asc',
  onRowClick = null,
  rowKey = 'id',
}) {
  const handleSort = (column) => {
    if (!column.sortable || !onSort) return;
    const newOrder = sortBy === column.key && sortOrder === 'asc' ? 'desc' : 'asc';
    onSort(column.key, newOrder);
  };

  const renderSortIcon = (column) => {
    if (!column.sortable) return null;
    if (sortBy !== column.key) return <Minus size={14} className="dt-sort-icon dt-sort-icon--inactive" />;
    return sortOrder === 'asc'
      ? <ArrowUp size={14} className="dt-sort-icon" />
      : <ArrowDown size={14} className="dt-sort-icon" />;
  };

  if (loading) {
    return (
      <div className="dt-container">
        <table className="dt-table">
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key}>{col.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 5 }).map((_, i) => (
              <tr key={i} className="dt-skeleton-row">
                {columns.map((col) => (
                  <td key={col.key}>
                    <div className="skeleton skeleton--text" style={{ width: `${60 + Math.random() * 30}%` }} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (!data || data.length === 0) {
    return (
      <div className="dt-empty">
        {emptyIcon && <div className="dt-empty__icon">{emptyIcon}</div>}
        <p className="dt-empty__text">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="dt-container">
      <table className="dt-table" id="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col.key}
                onClick={() => handleSort(col)}
                className={col.sortable ? 'dt-th--sortable' : ''}
                style={col.width ? { width: col.width } : undefined}
              >
                <div className="dt-th-content">
                  <span>{col.label}</span>
                  {renderSortIcon(col)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, rowIndex) => (
            <tr
              key={row[rowKey] || rowIndex}
              onClick={() => onRowClick?.(row)}
              className={onRowClick ? 'dt-row--clickable' : ''}
              style={{ animationDelay: `${rowIndex * 30}ms` }}
            >
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row[col.key], row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
