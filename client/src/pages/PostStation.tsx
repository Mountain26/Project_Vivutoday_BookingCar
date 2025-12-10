import banner from "../assets/img/BannerPostStation.png";
const PostStation = () => {
  return (
    <div>
      <div
        style={{
          textAlign: "center",
          marginBottom: "30px",
          maxWidth: "100%",
        }}
      >
        <img
          src={banner} // Thay bằng URL ảnh thực tế của bạn (ví dụ: ảnh bến xe Gia Lam)
          style={{
            maxWidth: "100%",
            height: "auto",
          }}
        />
        <p style={{ fontSize: "14px", margin: "10px 0 0 0", color: "#666" }}>
          Bến xe Gia Lam
        </p>
      </div>
      <div
        style={{
          fontFamily: "Arial, sans-serif",
          maxWidth: "800px",
          margin: "0 auto",
          padding: "20px",
          lineHeight: "1.6",
          color: "#333",
          backgroundColor: "#fff",
        }}
      >
        {/* Main Title Section */}
        <div style={{ textAlign: "center", marginBottom: "30px" }}>
          <h1
            style={{
              fontSize: "28px",
              color: "#d32f2f",
              margin: "0 0 10px 0",
              borderBottom: "3px solid #d32f2f",
              paddingBottom: "10px",
            }}
          >
            Bến xe Gia Lam
          </h1>
          <p style={{ fontSize: "16px", margin: "0" }}>
            <strong>Địa chỉ:</strong> Quận Long Biên, Hà Nội
            <br />
            <strong>Điện thoại:</strong> 024.3827.1526
          </p>
        </div>

        {/* Introduction Paragraph */}
        <div style={{ marginBottom: "30px" }}>
          <p style={{ fontSize: "16px", textAlign: "justify" }}>
            Bến xe Gia Lam là bến xe hạng 2, nằm ở phía Đông Hà Nội, chuyên các
            tuyến xe khách đi các tỉnh phía Bắc và một số tỉnh phía Đông Bắc như
            Quảng Ninh, Hải Phòng, Lạng Sơn, Cao Bằng...
            <br />
            Khuôn viên bến rộng, sạch sẽ, có đầy đủ các dịch vụ như nhà chờ, nhà
            vệ sinh, khu ăn uống, gửi xe, wifi miễn phí... Hệ thống xe buýt nội
            thành cũng kết nối thuận tiện với bến xe này.
          </p>
        </div>

        {/* Station Image Placeholder */}
        <div
          style={{
            textAlign: "center",
            marginBottom: "30px",
            backgroundColor: "#f5f5f5",
            padding: "10px",
            borderRadius: "5px",
          }}
        >
          <img
            src="https://via.placeholder.com/600x400?text=Hinh+anh+Ben+xe+Gia+Lam"
            alt="Bến xe Gia Lam"
            style={{
              maxWidth: "100%",
              height: "auto",
              borderRadius: "5px",
            }}
          />
          <p style={{ fontSize: "14px", margin: "10px 0 0 0", color: "#666" }}>
            Bến xe Gia Lam
          </p>
        </div>

        {/* Routes to Quang Ninh Section */}
        <div style={{ marginBottom: "40px" }}>
          <h2
            style={{
              fontSize: "22px",
              color: "#d32f2f",
              margin: "0 0 15px 0",
              borderLeft: "4px solid #d32f2f",
              paddingLeft: "10px",
            }}
          >
            Hành trình xe từ bến xe Gia Lam đi Quảng Ninh
          </h2>
          <p
            style={{
              fontSize: "16px",
              textAlign: "justify",
              marginBottom: "20px",
            }}
          >
            Hiện nay có rất nhiều nhà xe điều hành tuyến Hà Nội - Quảng Ninh với
            tần suất dày đặc. Các hãng xe uy tín, chất lượng cao, giá vé phải
            chăng.
          </p>
          <p style={{ fontSize: "16px", textAlign: "justify" }}>
            <strong>1. Bến xe Gia Lam - Hạ Long</strong>
            <br />
            Xe chạy suốt ngày, giờ đầu tiên lúc 5h30, giờ cuối cùng lúc 20h30.
            Giá vé dao động từ 150.000 - 200.000đ/ve một chiều. Thời gian di
            chuyển khoảng 3 - 4 tiếng tùy loại xe.
          </p>
          <p
            style={{ fontSize: "16px", textAlign: "justify", margin: "20px 0" }}
          >
            <strong>2. Bến xe Gia Lam - Cẩm Pha</strong>
            <br />
            Xe chạy từ 6h00 - 18h00, giá vé từ 140.000đ. Thời gian di chuyển
            khoảng 3 tiếng.
          </p>

          {/* Buses Image Placeholder */}
          <div
            style={{
              textAlign: "center",
              margin: "20px 0",
              backgroundColor: "#f5f5f5",
              padding: "10px",
              borderRadius: "5px",
            }}
          >
            <img
              src="https://via.placeholder.com/600x300?text=Hinh+anh+Xe+buyt+tai+Ben+xe+Gia+Lam"
              alt="Xe buýt tại Bến xe Gia Lam"
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "5px",
              }}
            />
          </div>
        </div>

        {/* Other Routes Section */}
        <div style={{ marginBottom: "40px" }}>
          <h2
            style={{
              fontSize: "22px",
              color: "#d32f2f",
              margin: "0 0 15px 0",
              borderLeft: "4px solid #d32f2f",
              paddingLeft: "10px",
            }}
          >
            Xe từ bến xe Gia Lam đi các tỉnh khác
          </h2>
          <p
            style={{
              fontSize: "16px",
              textAlign: "justify",
              marginBottom: "20px",
            }}
          >
            Ngoài tuyến Hà Nội đi Quảng Ninh thì bến xe Gia Lam còn có các tuyến
            đi các tỉnh khác như sau:
          </p>
          <ul style={{ fontSize: "16px", paddingLeft: "20px" }}>
            <li>Vinh - Gia Lam</li>
            <li>Thanh Hóa - Gia Lam</li>
            <li>Nghệ An - Gia Lam</li>
            <li>Thái Nguyên - Gia Lam</li>
            <li>Bắc Giang - Gia Lam</li>
            <li>Bắc Ninh - Gia Lam</li>
            <li>Lạng Sơn - Gia Lam</li>
            <li>Cao Bằng - Gia Lam</li>
          </ul>

          {/* Truck/Bus Image Placeholder */}
          <div
            style={{
              textAlign: "center",
              margin: "20px 0",
              backgroundColor: "#f5f5f5",
              padding: "10px",
              borderRadius: "5px",
            }}
          >
            <img
              src="https://via.placeholder.com/600x300?text=Hinh+anh+Xe+tai+Ben+xe+Gia+Lam"
              alt="Xe tải tại Bến xe Gia Lam"
              style={{
                maxWidth: "100%",
                height: "auto",
                borderRadius: "5px",
              }}
            />
          </div>
        </div>

        {/* Bus Lines Table-like List */}
        <div style={{ marginBottom: "40px" }}>
          <h3
            style={{
              fontSize: "20px",
              color: "#d32f2f",
              margin: "0 0 15px 0",
            }}
          >
            Các tuyến xe buýt đi từ bến xe Gia Lam
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
              gap: "10px",
              fontSize: "14px",
            }}
          >
            <div>
              <strong>Vin - Gia Lam</strong>
            </div>
            <div>
              <strong>Xe - Long Thành</strong>
            </div>
            <div>
              <strong>Xe - Hưng Yên</strong>
            </div>
            <div>
              <strong>Xe - Bắc Ninh</strong>
            </div>
            <div>
              <strong>Xe - Hải Dương</strong>
            </div>
            <div>
              <strong>Xe - Thái Bình</strong>
            </div>
            <div>
              <strong>Xe - Nam Định</strong>
            </div>
            <div>
              <strong>Xe - Ninh Bình</strong>
            </div>
          </div>
          <p style={{ fontSize: "14px", color: "#666", marginTop: "10px" }}>
            Hotline: 1900 6067 | Chịu trách nhiệm: Công ty CP Vận tải Hà Nội |
            Giấy phép DMCA
          </p>
        </div>
      </div>
    </div>
  );
};

export default PostStation;
