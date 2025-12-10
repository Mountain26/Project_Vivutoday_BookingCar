import React from "react";
import benxegialam from "../assets/img/BX-GIA-LAM-6-1.jpg.png";
import benxequangbinh from "../assets/img/1.1.png.png";
import benxecantho from "../assets/img/BX-CAN-THO-MOI-1.jpg.png";
import benxevungtau from "../assets/img/BX-TP-VUNG-TAU-1.jpg.png";
import benxehanoi from "../assets/img/BX-GIA-LAM-6-1.jpg (1).png";
import benxethanhhoa from "../assets/img/BX-CAN-THO-MOI-1.jpg (1).png";
import benxetieubieu from "../assets/img/BX-TP-VUNG-TAU-1.jpg (1).png";
import benxequynhon from "../assets/img/1.1.png (1).png";
import "../styles/Station.css";
export default function BenXeContent() {
  const data = [
    {
      title: "Bến xe Gia Lâm",
      desc: "Hà Nội có nghĩa là được bao quanh bởi các con sông, tên gọi này phản ánh vị trí...",
      img: benxegialam,
    },
    {
      title: "Bến xe khách Quảng Bình",
      desc: "Đây là tỉnh thuộc vùng Duyên Hải Bắc Trung Bộ, được nhiều người biết đến qua...",
      img: benxequangbinh,
    },
    {
      title: "Bến xe Cần Thơ",
      desc: "Cần Thơ đang ngày càng phát triển và thay đổi về mọi mặt, theo đó ngành du lịch...",
      img: benxecantho,
    },
    {
      title: "Bến xe Vũng Tàu",
      desc: "Vũng Tàu là thành phố thuộc tỉnh Bà Rịa – Vũng Tàu, nằm ở vùng Đông Nam Bộ với...",
      img: benxevungtau,
    },
    {
      title: "Danh sách bến xe Hà Nội",
      desc: "Hà Nội là một thành phố thủ đô sầm uất của Việt Nam, nói về Hà Nội khá nhiều du...",
      img: benxehanoi,
    },
    {
      title: "Bến xe Thanh Hóa",
      desc: "Thanh Hóa là vùng đất nổi tiếng với nhiều cảnh đẹp hùng vĩ, cũng là quê hương của...",
      img: benxethanhhoa,
    },
    {
      title: "Bến xe tiêu biểu hai miền Nam Bắc",
      desc: "Tổng hợp danh sách...",
      img: benxetieubieu,
    },
    {
      title: "Bến xe Quy Nhơn - Bình Định",
      desc: "Bến xe khu vực miền Trung...",
      img: benxequynhon,
    },
  ];

  return (
    <div className="container py-5">
      <div className="d-flex justify-content-center my-4">
        <div className="title-with-line d-flex align-items-center">
          <div className="yellow-line-vertical"></div>
          <h1 className="fw-bold m-0 ms-3 title-text">BẾN XE</h1>
        </div>
      </div>

      <div className="row g-4">
        {data.map((item, i) => (
          <div key={i} className="col-12 col-sm-6 col-md-4 col-lg-3">
            <div className="card h-100 shadow-sm">
              <img src={item.img} alt={item.title} className="card-img-top" />
              <div className="card-body">
                <h5 className="card-title fw-semibold">{item.title}</h5>
                <p className="card-text text-muted">{item.desc}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Pagination */}
      <div className="d-flex justify-content-center align-items-center gap-2 mt-4">
        {[1, 2, 3, 4].map((p) => (
          <button
            key={p}
            className="btn rounded-circle border border-dark text-dark pagination-btn"
          >
            {p}
          </button>
        ))}
        <span className="mx-2">…</span>
        <button className="btn rounded-circle border border-dark text-dark pagination-btn">
          149
        </button>
        <button className="btn rounded-circle border border-dark text-dark pagination-btn">
          &gt;
        </button>
      </div>
      <p className=" text-muted mt-4 mx-auto" style={{ maxWidth: "700px" }}>
        Tập hợp các bến xe và thông tin chi tiết lịch trình, giờ khởi hành của
        các nhà xe có tại bến.
      </p>
    </div>
  );
}
