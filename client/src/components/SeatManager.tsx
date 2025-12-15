import { useState, useEffect } from "react";
import "../styles/SeatManager.css";
import { Armchair, Save } from "lucide-react";

interface Seat {
  id: string;
  row: number;
  col: number;
  type: "standard" | "vip" | "empty";
  label: string;
}

interface Vehicle {
  id: string;
  name: string;
  licensePlate: string;
}

export function SeatManager() {
  const [vehicles] = useState<Vehicle[]>([
    { id: "1", name: "Giường nằm 40 chỗ", licensePlate: "51F-123.45" },
    { id: "2", name: "Ghế ngồi 45 chỗ", licensePlate: "51G-678.90" },
    { id: "3", name: "Limousine 24 chỗ", licensePlate: "51H-234.56" },
  ]);

  const [selectedVehicle, setSelectedVehicle] = useState<string>("1");
  const [rows, setRows] = useState(10);
  const [cols, setCols] = useState(4);
  const [seats, setSeats] = useState<Seat[]>([]);

  // Generate initial seat layout when vehicle or dimensions change
  useEffect(() => {
    generateSeats();
  }, [selectedVehicle, rows, cols]);

  const generateSeats = () => {
    const newSeats: Seat[] = [];
    let seatNumber = 1;
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        // Skip middle aisle for buses
        if (col === 2) {
          newSeats.push({
            id: `${row}-${col}`,
            row,
            col,
            type: "empty",
            label: "",
          });
        } else {
          newSeats.push({
            id: `${row}-${col}`,
            row,
            col,
            type: "standard",
            label: `A${seatNumber}`,
          });
          seatNumber++;
        }
      }
    }
    setSeats(newSeats);
  };

  const toggleSeatType = (id: string) => {
    setSeats(
      seats.map((seat) => {
        if (seat.id === id) {
          if (seat.type === "empty") return seat;
          const types: ("standard" | "vip" | "empty")[] = [
            "standard",
            "vip",
            "empty",
          ];
          const currentIndex = types.indexOf(seat.type);
          const nextType = types[(currentIndex + 1) % types.length];
          return { ...seat, type: nextType };
        }
        return seat;
      })
    );
  };

  const handleSave = () => {
    alert("Sơ đồ ghế đã được lưu thành công!");
  };

  const getSeatColor = (type: string) => {
    switch (type) {
      case "standard":
        return "bg-blue-500 hover:bg-blue-600";
      case "vip":
        return "bg-purple-500 hover:bg-purple-600";
      case "empty":
        return "bg-gray-100 cursor-not-allowed";
      default:
        return "bg-gray-300";
    }
  };

  const seatCounts = {
    standard: seats.filter((s) => s.type === "standard").length,
    vip: seats.filter((s) => s.type === "vip").length,
    total: seats.filter((s) => s.type !== "empty").length,
  };

  return (
    <div className="seat-manager">
      {/* Controls */}
      <div className="sm-config">
        <h3 className="sm-title">Cấu hình sơ đồ ghế</h3>

        <div className="sm-controls">
          <div>
            <label className="form-label">Chọn xe</label>
            <select
              value={selectedVehicle}
              onChange={(e) => setSelectedVehicle(e.target.value)}
              className="select"
            >
              {vehicles.map((vehicle) => (
                <option key={vehicle.id} value={vehicle.id}>
                  {vehicle.licensePlate} - {vehicle.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label">Số hàng</label>
            <input
              type="number"
              value={rows}
              onChange={(e) =>
                setRows(Math.max(1, parseInt(e.target.value) || 1))
              }
              className="input"
              min="1"
              max="20"
            />
          </div>

          <div>
            <label className="form-label">Số cột</label>
            <input
              type="number"
              value={cols}
              onChange={(e) =>
                setCols(Math.max(1, parseInt(e.target.value) || 1))
              }
              className="input"
              min="1"
              max="6"
            />
          </div>
        </div>

        <div className="sm-legend">
          <div className="flex items-center gap-2">
            <div className="legend-box legend-box--blue"></div>
            <span className="legend-text">
              Ghế thường ({seatCounts.standard})
            </span>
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
              Tổng số ghế:{" "}
              <span className="text-primary">{seatCounts.total}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Seat Layout */}
      <div className="sm-layout">
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="sm-title">Sơ đồ ghế</h3>
            <p className="muted-xs">Nhấp vào ghế để thay đổi loại ghế</p>
          </div>
          <button onClick={handleSave} className="btn btn-success">
            <Save className="w-5 h-5" />
            Lưu sơ đồ
          </button>
        </div>

        {/* Driver indicator */}
        <div className="sm-driver">
          <div className="sm-driver__badge">🚗 Tài xế</div>
        </div>

        {/* Seat Grid */}
        <div className="sm-grid">
          <div className="sm-grid__inner">
            <div className="sm-grid__rows">
              {Array.from({ length: rows }, (_, rowIndex) => (
                <div key={rowIndex} className="sm-row">
                  {Array.from({ length: cols }, (_, colIndex) => {
                    const seat = seats.find(
                      (s) => s.row === rowIndex && s.col === colIndex
                    );
                    if (!seat) return null;

                    if (seat.type === "empty") {
                      return (
                        <div key={seat.id} className="sm-cell sm-cell--aisle">
                          {/* Empty space for aisle */}
                        </div>
                      );
                    }

                    return (
                      <button
                        key={seat.id}
                        onClick={() => toggleSeatType(seat.id)}
                        className={`sm-seat ${getSeatColor(seat.type)}`}
                        title={`${seat.label} - ${
                          seat.type === "standard" ? "Ghế thường" : "Ghế VIP"
                        }`}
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

        <div className="sm-tip">
          <p className="muted-xs text-primary">
            💡 Mẹo: Nhấp vào ghế để chuyển đổi giữa Ghế thường → Ghế VIP → Lối
            đi → Ghế thường
          </p>
        </div>
      </div>

      {/* Seat List */}
      <div className="sm-list">
        <h3 className="sm-title mb-4">Danh sách ghế</h3>
        <div className="sm-list__grid">
          {seats
            .filter((s) => s.type !== "empty")
            .map((seat) => (
              <div
                key={seat.id}
                className={`sm-list__item ${
                  seat.type === "standard" ? "item--standard" : "item--vip"
                }`}
              >
                <Armchair
                  className={`item__icon ${
                    seat.type === "standard" ? "icon--blue" : "icon--purple"
                  }`}
                />
                <div>
                  <p className="item__label">{seat.label}</p>
                  <p className="item__sub">
                    {seat.type === "standard" ? "Thường" : "VIP"}
                  </p>
                </div>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
