import styles from "../styles/CheckTicket.module.css";
import Header from "../components/Header";
import Footer from "../components/Footer";
import banner from "../assets/img/vivu-phone-banner.png.png";
function CheckTicket() {
  return (
    <>
      <Header />
      <div className={styles["section-content"]}>
        <div className={styles.information}>
          <div className={styles["text-center"]}>
            <h2 style={{ fontWeight: "700" }}>Nhập thông tin vé xe</h2>
            <form>
              <input type="text" id="ticketCode" placeholder="Mã Vé" />
              <div id="ticketCodeError" className={styles["error-message"]} />
              <input
                type="text"
                id="phoneNumber"
                placeholder="Số điện thoại (Bắt Buộc)"
              />
              <div id="phoneNumberError" className={styles["error-message"]} />
              <button
                type="submit"
                className={`${styles.btn} ${styles.check_ticket}`}
              >
                Kiểm tra vé
              </button>
              <p>
                <b>
                  Lưu ý:
                  <br />
                </b>{" "}
                Trường hợp bạn không thể hủy vé qua mạng hoặc
                <br /> muốn đổi sang đơn hàng khác vui lòng liên hệ
                <br /> chúng tôi qua số điện thoại{" "}
                <b>
                  1900 7070 hoặc
                  <br /> 1900969681
                </b>
              </p>
            </form>
          </div>
          <div className={styles.result}>
            <div className={styles["result-content"]}>
              <div className={styles["result-item"]}></div>
            </div>
          </div>
          <div className={styles["promo-banner"]}>
            <p className={styles["Reminder-text"]}>
              Vui lòng nhập vào thông tin và bấm kiểm tra vé
            </p>
            <img src={banner} alt="Promo Banner" />
          </div>
        </div>
      </div>
      <Footer />
    </>
  );
}

export default CheckTicket;
