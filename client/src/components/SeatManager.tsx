import Pagination from "./Pagination";
import { usePagination } from "../hooks/usePagination";
import { API_BASE_URL } from "../api/config";
import { useEffect, useMemo, useState } from "react";
import { Armchair, Save } from "lucide-react";
import axios from "axios";
import "../styles/SeatManager.css";

type SeatType = "normal" | "vip" | "empty";

type SeatStatus = "available" | "booked";

type SeatCell = {
  key: string;
  row: number;
  col: number;
  type: SeatType;
  label: string;
  persistedId?: string;
  status: SeatStatus;
};

type ScheduleOption = {
  id: string;
  label: string;
  seatMapId?: string;
};

type SchedulePayload = {
  id: string | number;
  routeName?: string;
  vehiclePlate?: string;
  departureTime?: string;
  seatMapId?: string;
};

type SeatCatalogEntry = {
  id: string;
  label: string;
  type: "normal" | "vip";
  status?: SeatStatus;
  heldByTicketId?: string | null;
  holdExpiresAt?: string | null;
};

type SeatMapPayload = {
  id: string;
  scheduleId: string;
  seatLayout: Array<Array<string | null>>;
  seatCatalog: SeatCatalogEntry[];
};


const DEFAULT_ROWS = 10;
const DEFAULT_COLS = 4;

const buildSeatKey = (row: number, col: number) => `${row}-${col}`;

const buildSeatLabel = (row: number, col: number) => `S${row + 1}-${col + 1}`;

const computeAisleColumns = (seatList: SeatCell[], columnCount: number) => {
  const aisle = new Set<number>();
  for (let column = 0; column < columnCount; column++) {
    const cells = seatList.filter((seat) => seat.col === column);
    if (cells.length && cells.every((seat) => seat.type === "empty")) {
      aisle.add(column);
    }
  }
  return aisle;
};

const normalizeSeatLayout = (seatLayout: SeatMapPayload["seatLayout"]) => {
  if (!Array.isArray(seatLayout)) {
    return [] as Array<Array<string | null>>;
  }
  return seatLayout.map((column) => {
    if (!Array.isArray(column)) {
      return [] as Array<string | null>;
    }
    return column.map((seatId) => (seatId === undefined ? null : seatId));
  });
};

export function SeatManager() {
  const [scheduleOptions, setScheduleOptions] = useState<ScheduleOption[]>([]);
  const [selectedScheduleId, setSelectedScheduleId] = useState<string>("");
  const [seatMapId, setSeatMapId] = useState<string | null>(null);
  const [rows, setRows] = useState<number>(DEFAULT_ROWS);
  const [cols, setCols] = useState<number>(DEFAULT_COLS);
  const [seats, setSeats] = useState<SeatCell[]>([]);
  const seatRows = usePagination(seats.filter(seat => seat.type !== "empty"), 10, selectedScheduleId);
  const seatCards = usePagination(seats.filter(seat => seat.type !== "empty"), 6, selectedScheduleId);
  const [loadingOptions, setLoadingOptions] = useState<boolean>(false);
  const [loadingSeatMap, setLoadingSeatMap] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");

  useEffect(() => {
    const fetchSchedules = async () => {
      try {
        setLoadingOptions(true);
        setErrorMessage("");
        const response = await axios.get(`${API_BASE_URL}/schedules`);
        const data = response.data as SchedulePayload[];
        const options = data.map((schedule) => {
          const id = String(schedule.id);
          const labelParts = [schedule.vehiclePlate, schedule.routeName, schedule.departureTime].filter(
            (value): value is string => Boolean(value)
          );
          const labelText = labelParts.length ? labelParts.join(" | ") : `Lịch trình ${id}`;
          return {
            id,
            label: labelText,
            seatMapId: schedule.seatMapId,
          } as ScheduleOption;
        });
        setScheduleOptions(options);
        if (options.length) {
          setSelectedScheduleId(options[0].id);
        }
      } catch (error) {
        console.error("SeatManager load schedules", error);
        setErrorMessage("Không thể tải danh sách lịch trình.");
      } finally {
        setLoadingOptions(false);
      }
    };

    void fetchSchedules();
  }, []);

  useEffect(() => {
    if (!selectedScheduleId) {
      return;
    }

    const scheduleOption = scheduleOptions.find((option) => option.id === selectedScheduleId);
    const loadSeatMap = async () => {
      try {
        setLoadingSeatMap(true);
        setErrorMessage("");
        setSuccessMessage("");

        let seatMap: SeatMapPayload | null = null;

        if (scheduleOption?.seatMapId) {
          try {
            const response = await axios.get(`${API_BASE_URL}/seatMaps/${scheduleOption.seatMapId}`);
            seatMap = response.data as SeatMapPayload;
          } catch { /* ignore */ }
        }

        if (!seatMap) {
          try {
            const response = await axios.get(
              `${API_BASE_URL}/seatMaps?scheduleId=${encodeURIComponent(selectedScheduleId)}`
            );
            const results = response.data as SeatMapPayload[];
            seatMap = results[0] ?? null;
          } catch { /* ignore */ }
        }

        if (!seatMap) {
          setSeatMapId(null);
          const defaultSeats = generateDefaultSeats(DEFAULT_ROWS, DEFAULT_COLS);
          setRows(DEFAULT_ROWS);
          setCols(DEFAULT_COLS);
          setSeats(defaultSeats);
          return;
        }

        const normalizedColumns = normalizeSeatLayout(seatMap.seatLayout);
        const derivedCols = normalizedColumns.length || DEFAULT_COLS;
        const derivedRows = normalizedColumns.reduce((max, column) => {
          return column.length > max ? column.length : max;
        }, 0);
        const safeRows = derivedRows || DEFAULT_ROWS;

        const catalogMap = seatMap.seatCatalog.reduce<Record<string, SeatCatalogEntry>>(
          (accumulator, catalogSeat) => {
            accumulator[String(catalogSeat.id)] = catalogSeat;
            return accumulator;
          },
          {}
        );

        const cells: SeatCell[] = [];
        for (let columnIndex = 0; columnIndex < derivedCols; columnIndex++) {
          const column = normalizedColumns[columnIndex] ?? [];
          for (let rowIndex = 0; rowIndex < safeRows; rowIndex++) {
            const seatId = column[rowIndex] ?? null;
            if (!seatId) {
              cells.push({
                key: buildSeatKey(rowIndex, columnIndex),
                row: rowIndex,
                col: columnIndex,
                type: "empty",
                label: "",
                status: "available",
              });
              continue;
            }

            const catalogSeat = catalogMap[String(seatId)];
            const label = catalogSeat?.label ?? String(seatId);
            cells.push({
              key: buildSeatKey(rowIndex, columnIndex),
              row: rowIndex,
              col: columnIndex,
              type: catalogSeat?.type === "vip" ? "vip" : "normal",
              label,
              persistedId: String(seatId),
              status: catalogSeat?.status === "booked" ? "booked" : "available",
            });
          }
        }

        setSeatMapId(seatMap.id);
        setRows(safeRows);
        setCols(derivedCols);
        setSeats(cells);
      } catch (error) {
        console.error("SeatManager load seat map", error);
        setErrorMessage("Không thể tải sơ đồ ghế.");
      } finally {
        setLoadingSeatMap(false);
      }
    };

    void loadSeatMap();
  }, [selectedScheduleId, scheduleOptions]);

  const seatCounts = useMemo(() => {
    return seats.reduce(
      (accumulator, seat) => {
        if (seat.type === "normal") {
          accumulator.normal += 1;
        }
        if (seat.type === "vip") {
          accumulator.vip += 1;
        }
        if (seat.type !== "empty") {
          accumulator.total += 1;
        }
        return accumulator;
      },
      { normal: 0, vip: 0, total: 0 }
    );
  }, [seats]);

  const toggleSeatType = (key: string) => {
    setSeats((prevSeats) =>
      prevSeats.map((seat) => {
        if (seat.key !== key) {
          return seat;
        }

        if (seat.type === "normal") {
          return { ...seat, type: "vip" };
        }

        if (seat.type === "vip") {
          return { ...seat, type: "empty", status: "available" };
        }

        const fallbackLabel = seat.label.trim().length ? seat.label : buildSeatLabel(seat.row, seat.col);
        return {
          ...seat,
          type: "normal",
          label: fallbackLabel,
          persistedId: seat.persistedId ?? fallbackLabel,
          status: "available",
        };
      })
    );
  };

  const resizeSeatGrid = (nextRows: number, nextCols: number) => {
    setSeats((prevSeats) => {
      const aisleColumns = computeAisleColumns(prevSeats, cols);
      const nextSeatList: SeatCell[] = [];

      for (let rowIndex = 0; rowIndex < nextRows; rowIndex++) {
        for (let columnIndex = 0; columnIndex < nextCols; columnIndex++) {
          const existing = prevSeats.find((seat) => seat.row === rowIndex && seat.col === columnIndex);
          if (existing) {
            nextSeatList.push({
              ...existing,
              key: buildSeatKey(rowIndex, columnIndex),
              row: rowIndex,
              col: columnIndex,
            });
            continue;
          }

          const isAisleColumn = aisleColumns.has(columnIndex);
          const fallbackLabel = buildSeatLabel(rowIndex, columnIndex);
          nextSeatList.push({
            key: buildSeatKey(rowIndex, columnIndex),
            row: rowIndex,
            col: columnIndex,
            type: isAisleColumn ? "empty" : "normal",
            label: isAisleColumn ? "" : fallbackLabel,
            persistedId: isAisleColumn ? undefined : fallbackLabel,
            status: "available",
          });
        }
      }

      return nextSeatList;
    });

    setRows(nextRows);
    setCols(nextCols);
  };

  const handleRowsChange = (value: number) => {
    const nextRows = Math.max(1, Math.min(40, value));
    resizeSeatGrid(nextRows, cols);
  };

  const handleColsChange = (value: number) => {
    const nextCols = Math.max(1, Math.min(8, value));
    resizeSeatGrid(rows, nextCols);
  };

  const serializeSeatMap = () => {
    const layout: Array<Array<string | null>> = Array.from({ length: cols }, () => Array(rows).fill(null));
    const catalogMap = new Map<string, SeatCatalogEntry>();

    seats.forEach((seat) => {
      if (seat.row >= rows || seat.col >= cols) {
        return;
      }

      if (seat.type === "empty") {
        layout[seat.col][seat.row] = null;
        return;
      }

      const seatId = seat.persistedId ?? seat.label ?? buildSeatLabel(seat.row, seat.col);
      const label = seat.label.trim().length ? seat.label : seatId;

      layout[seat.col][seat.row] = seatId;
      catalogMap.set(seatId, {
        id: seatId,
        label,
        type: seat.type,
        status: seat.status ?? "available",
        heldByTicketId: null,
        holdExpiresAt: null,
      });
    });

    return {
      seatLayout: layout,
      seatCatalog: Array.from(catalogMap.values()),
    };
  };

  const handleSave = async () => {
    if (!selectedScheduleId) {
      return;
    }

    try {
      setSaving(true);
      setErrorMessage("");
      setSuccessMessage("");

      const serialized = serializeSeatMap();
      const payload: SeatMapPayload = {
        id: seatMapId ?? `seatmap-schedule-${selectedScheduleId}`,
        scheduleId: selectedScheduleId,
        seatLayout: serialized.seatLayout,
        seatCatalog: serialized.seatCatalog,
      };

      const endpoint = seatMapId
        ? `${API_BASE_URL}/seatMaps/${payload.id}`
        : `${API_BASE_URL}/seatMaps`;
      const method = seatMapId ? "put" : "post";
      const response = await axios[method](endpoint, payload, {
        headers: { "Content-Type": "application/json" },
      });
      if (!seatMapId && response.data?.id) {
        setSeatMapId(response.data.id);
      }
      setSuccessMessage("Sơ đồ ghế đã được lưu thành công!");
    } catch (error) {
      console.error("SeatManager save", error);
      setErrorMessage(axios.isAxiosError(error) ? error.response?.data?.message || "Không thể lưu sơ đồ ghế. Vui lòng thử lại." : "Không thể lưu sơ đồ ghế. Vui lòng thử lại.");
    } finally {
      setSaving(false);
    }
  };

  const getSeatColor = (type: SeatType, status?: SeatStatus) => {
    if (type === "empty") return "bg-gray-100 cursor-not-allowed";
    if (status === "booked") return "bg-red-400 hover:bg-red-500";
    if (type === "vip") return "bg-purple-500 hover:bg-purple-600";
    if (type === "normal") return "bg-blue-500 hover:bg-blue-600";
    return "bg-gray-300";
  };

  // Toggle seat status (booked <-> available)
  const toggleSeatStatus = (key: string) => {
    setSeats((prevSeats) =>
      prevSeats.map((seat) => {
        if (seat.key !== key || seat.type === "empty") {
          return seat;
        }
        return {
          ...seat,
          status: seat.status === "booked" ? "available" : "booked",
        };
      })
    );
  };

  const scheduleDisabled = loadingOptions || loadingSeatMap || saving;

  return (
    <div className="seat-manager">
      <div className="sm-config">
        <h3 className="sm-title">Cấu hình sơ đồ ghế</h3>

        {errorMessage && <div className="sm-alert sm-alert--error">{errorMessage}</div>}
        {successMessage && <div className="sm-alert sm-alert--success">{successMessage}</div>}

        <div className="sm-controls">
          <div>
            <label className="form-label">Chọn chuyến</label>
            <select
              className="select"
              value={selectedScheduleId}
              onChange={(event) => setSelectedScheduleId(event.target.value)}
              disabled={scheduleDisabled || !scheduleOptions.length}
            >
              {scheduleOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Số hàng</label>
            <input
              type="number"
              className="input"
              value={rows}
              min={1}
              max={40}
              disabled={loadingSeatMap || saving}
              onChange={(event) => handleRowsChange(parseInt(event.target.value, 10) || 1)}
            />
          </div>

          <div>
            <label className="form-label">Số cột</label>
            <input
              type="number"
              className="input"
              value={cols}
              min={1}
              max={8}
              disabled={loadingSeatMap || saving}
              onChange={(event) => handleColsChange(parseInt(event.target.value, 10) || 1)}
            />
          </div>
        </div>

        <div className="sm-legend">
          <div className="flex items-center gap-2">
            <div className="legend-box legend-box--blue"></div>
            <span className="legend-text">Ghế thường ({seatCounts.normal})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="legend-box legend-box--purple"></div>
            <span className="legend-text">Ghế VIP ({seatCounts.vip})</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="legend-box legend-box--aisle"></div>
            <span className="legend-text">Lối đi</span>
          </div>
            <div className="legend-total">
              <p className="legend-text">
                Tổng số ghế: <span className="text-primary">{seatCounts.total}</span>
              </p>
            </div>
        </div>
      </div>

      <div className="sm-layout">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="sm-title">Sơ đồ ghế</h3>
            <p className="muted-xs">
              {loadingSeatMap
                ? "Đang tải sơ đồ ghế..."
                : "Nhấp vào ghế để thay đổi loại ghế"}
            </p>
          </div>
          <button
            onClick={handleSave}
            className="btn btn-success"
            disabled={loadingSeatMap || saving}
          >
            <Save className="w-5 h-5" />
            {saving ? "Đang lưu..." : "Lưu sơ đồ"}
          </button>
        </div>

        <div className="sm-driver">
          <div className="sm-driver__badge">🚗 Tài xế</div>
        </div>

        <div className="sm-grid">
          <div className="sm-grid__inner">
            <div className="sm-grid__rows">
              {Array.from({ length: rows }, (_, rowIndex) => (
                <div key={rowIndex} className="sm-row">
                  {Array.from({ length: cols }, (_, columnIndex) => {
                    const seat = seats.find(
                      (cell) => cell.row === rowIndex && cell.col === columnIndex
                    );

                    if (!seat) {
                      return (
                        <div key={buildSeatKey(rowIndex, columnIndex)} className="sm-cell sm-cell--aisle" />
                      );
                    }

                    if (seat.type === "empty") {
                      return (
                        <div key={seat.key} className="sm-cell sm-cell--aisle" />
                      );
                    }

                    const seatTitle = `${seat.label} - ${seat.type === "vip" ? "Ghế VIP" : "Ghế thường"}`;

                    return (
                      <button
                        key={seat.key}
                        type="button"
                        onClick={() => toggleSeatType(seat.key)}
                        className={`sm-seat ${getSeatColor(seat.type)}`}
                        title={seatTitle}
                        disabled={loadingSeatMap || saving}
                      >
                        <Armchair className="w-5 h-5" />
                        <span className="seat-label">{seat.label}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Removed tip line as requested */}
            {/* Seat status management table for admin */}
            <div className="sm-seat-status-table" style={{ marginTop: 32 }}>
              <h3 className="sm-title mb-2">Quản lý trạng thái ghế</h3>
              <table className="table seat-status-table-custom">
                <thead>
                  <tr>
                    <th>STT</th>
                    <th>Mã ghế</th>
                    <th>Loại ghế</th>
                    <th>Trạng thái</th>
                  </tr>
                </thead>
                <tbody>
                  {seatRows.items.map((seat, idx) => (
                    <tr key={seat.key}>
                      <td>{(seatRows.page - 1) * seatRows.pageSize + idx + 1}</td>
                      <td>{seat.label}</td>
                      <td>{seat.type === 'vip' ? 'VIP' : 'Thường'}</td>
                      <td>
                        <span
                          className={`seat-status-badge ${seat.status === 'booked' ? 'badge-booked' : 'badge-available'}`}
                          style={{
                            display: 'inline-block',
                            minWidth: 70,
                            padding: '6px 14px',
                            borderRadius: 16,
                            cursor: loadingSeatMap || saving ? 'not-allowed' : 'pointer',
                            background: seat.status === 'booked' ? '#ffeaea' : '#eaffea',
                            color: seat.status === 'booked' ? '#d32f2f' : '#388e3c',
                            fontWeight: 600,
                            textAlign: 'center',
                            border: seat.status === 'booked' ? '1px solid #d32f2f' : '1px solid #388e3c',
                            transition: 'background 0.2s, color 0.2s',
                          }}
                          onClick={() => !(loadingSeatMap || saving) && toggleSeatStatus(seat.key)}
                        >
                          {seat.status === 'booked' ? 'Đã đặt' : 'Trống'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <Pagination {...seatRows} label="ghế" />
              <style>{`
                .seat-status-table-custom {
                  width: 100%;
                  border-collapse: separate;
                  border-spacing: 0;
                  background: #fff;
                  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
                  border-radius: 6px;
                  overflow: hidden;
                }
                .seat-status-table-custom th, .seat-status-table-custom td {
                  padding: 12px 16px;
                  border-bottom: 1px solid #f0f0f0;
                  text-align: center;
                }
                .seat-status-table-custom th {
                  background: #f7f7f7;
                  font-weight: 700;
                  color: #333;
                  font-size: 15px;
                }
                .seat-status-table-custom tr:last-child td {
                  border-bottom: none;
                }
                .seat-status-badge {
                  user-select: none;
                  min-width: 90px;
                  max-width: 90px;
                  width: 90px;
                  display: inline-block;
                  text-align: center;
                  transition: background 0.2s, color 0.2s;
                  box-sizing: border-box;
                  border-radius: 5px;
                }
                .seat-status-badge.badge-booked:hover {
                  background: #ffd6d6;
                  color: #b71c1c;
                }
                .seat-status-badge.badge-available:hover {
                  background: #d6ffd6;
                  color: #1b5e20;
                }
              `}</style>
            </div>
      </div>

      <div className="sm-list">
        <h3 className="sm-title mb-4">Danh sách ghế</h3>
        <div className="sm-list__grid paginated-card-grid">
          {seatCards.items.map((seat) => (
              <div
                key={seat.key}
                className={`sm-list__item ${seat.type === "vip" ? "item--vip" : "item--standard"}`}
              >
                <Armchair className={`item__icon ${seat.type === "vip" ? "icon--purple" : "icon--blue"}`} />
                <div>
                  <p className="item__label">{seat.label}</p>
                  <p className="item__sub">{seat.type === "vip" ? "VIP" : "Thường"}</p>
                </div>
              </div>
            ))}
        </div>
        <Pagination {...seatCards} label="ghế" />
      </div>
    </div>
  );
}

function generateDefaultSeats(rowCount: number, columnCount: number): SeatCell[] {
  const seats: SeatCell[] = [];
  for (let rowIndex = 0; rowIndex < rowCount; rowIndex++) {
    for (let columnIndex = 0; columnIndex < columnCount; columnIndex++) {
      const label = buildSeatLabel(rowIndex, columnIndex);
      seats.push({
        key: buildSeatKey(rowIndex, columnIndex),
        row: rowIndex,
        col: columnIndex,
        type: columnCount === 4 && columnIndex === 2 ? "empty" : "normal",
        label: columnCount === 4 && columnIndex === 2 ? "" : label,
        persistedId: columnCount === 4 && columnIndex === 2 ? undefined : label,
        status: "available",
      });
    }
  }
  return seats;
}
