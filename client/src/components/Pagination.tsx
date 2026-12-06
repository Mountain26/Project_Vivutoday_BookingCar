import { ChevronLeft, ChevronRight } from "lucide-react";
import "../styles/Pagination.css";

type Props = {
  total: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  label?: string;
};
export default function Pagination({
  total,
  page,
  pageSize,
  onPageChange,
  label = "dữ liệu",
}: Props) {
  if (!total) return null;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.max(1, Math.min(page, totalPages));
  const start = Math.max(1, Math.min(current - 1, totalPages - 2));
  const numbers = [
    ...new Set([
      1,
      ...Array.from(
        { length: Math.min(3, totalPages) },
        (_, index) => start + index,
      ),
      totalPages,
    ]),
  ].sort((a, b) => a - b);
  return (
    <nav className="app-pagination" aria-label={`Phân trang ${label}`}>
      <p
        className="app-pagination-summary"
        aria-live="polite"
        aria-atomic="true"
      >
        Hiển thị {(current - 1) * pageSize + 1}–
        {Math.min(current * pageSize, total)} / {total} {label}
        <span>
          Trang {current} / {totalPages}
        </span>
      </p>
      {totalPages > 1 && (
        <div className="app-pagination-buttons">
          <button
            type="button"
            aria-label="Trang trước"
            disabled={current === 1}
            onClick={() => onPageChange(current - 1)}
          >
            <ChevronLeft size={18} />
          </button>
          {numbers.map((number, index) => (
            <span className="app-pagination-number" key={number}>
              {index > 0 && number - numbers[index - 1] > 1 && (
                <span className="app-pagination-gap" aria-hidden="true">
                  …
                </span>
              )}
              <button
                type="button"
                aria-label={`Trang ${number}`}
                aria-current={number === current ? "page" : undefined}
                onClick={() => onPageChange(number)}
              >
                {number}
              </button>
            </span>
          ))}
          <button
            type="button"
            aria-label="Trang sau"
            disabled={current === totalPages}
            onClick={() => onPageChange(current + 1)}
          >
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </nav>
  );
}
