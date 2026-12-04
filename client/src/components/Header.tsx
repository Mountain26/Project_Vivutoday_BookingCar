import { useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import styles from "../styles/Header.module.css";
import logo from "../assets/img/logoxin.png";

type NavItem = {
  label: string;
  path: string;
  matchPaths?: string[];
};

const NAV_ITEMS: NavItem[] = [
  { label: "TRANG CHỦ", path: "/", matchPaths: ["/"] },
  { label: "GIỚI THIỆU", path: "/introduce", matchPaths: ["/introduce"] },
  { label: "TUYẾN ĐƯỜNG", path: "/ticket", matchPaths: ["/ticket"] },
  { label: "CHỌN GHẾ", path: "/seat-selection", matchPaths: ["/seat-selection", "/payment"] },
  { label: "HỒ SƠ", path: "/profile", matchPaths: ["/profile"] },
  { label: "ĐĂNG NHẬP", path: "/login", matchPaths: ["/login"] },
];

function Header() {
  const navigate = useNavigate();
  const location = useLocation();
  const menuToggleRef = useRef<HTMLInputElement>(null);

  const handleNavigate = (path: string) => {
    if (menuToggleRef.current) {
      menuToggleRef.current.checked = false;
    }
    navigate(path);
  };

  const isActive = (item: NavItem) => {
    const paths = item.matchPaths ?? [item.path];
    return paths.includes(location.pathname);
  };

  return (
    <header>
      <input
        ref={menuToggleRef}
        type="checkbox"
        id="menu-toggle"
        className={styles.menuToggle}
      />
      <div className={styles.background}>
        <div className={styles["top-bar"]}>
          <div>
            <i
              className="fa-solid fa-bus-simple"
              style={{ color: "#ffffff" }}
            ></i>{" "}
            Hệ thống Đặt vé Xe Toàn Quốc
          </div>
          <div className={styles.contact}>
            <i
              className="fa-solid fa-envelope"
              style={{ color: "#ffffff" }}
            ></i>{" "}
            info.vivutoday@gmail.com |{" "}
            <i className="fa-solid fa-phone" style={{ color: "#ffffff" }}></i>{" "}
            1900 0152
          </div>
        </div>
      </div>
      <div className={styles.navbar}>
        <div
          style={{ width: "10%", cursor: "pointer" }}
          onClick={() => handleNavigate("/")}
        >
          <img src={logo} alt="logo" className={styles.logo} />
        </div>
        <label htmlFor="menu-toggle" className={styles["hamburger-menu"]}>
          <i className="fa-solid fa-bars" style={{ color: "#1190D4" }}></i>
        </label>

        <div className={styles.navWrapper}>
          <label htmlFor="menu-toggle" className={styles.overlay}></label>
          <div className={styles["nav-links"]}>
            <div className={styles.mobileHeader}>
              <input
                type="text"
                placeholder="Tìm kiếm"
                className={styles.mobileSearch}
              />
              <i
                className="fa-solid fa-magnifying-glass"
                style={{ color: "#FFA901", cursor: "pointer" }}
                onClick={() => handleNavigate("/ticket")}
              ></i>
            </div>
            <ul>
              {NAV_ITEMS.map((item) => (
                <li
                  key={item.path}
                  className={isActive(item) ? styles["this-page"] : undefined}
                  onClick={() => handleNavigate(item.path)}
                >
                  <label htmlFor="menu-toggle" style={{ cursor: "pointer" }}>
                    {item.label}
                  </label>
                </li>
              ))}
            </ul>
            <div
              className={`${styles["search-icon"]} ${styles["mobile-search"]}`}
              style={{ cursor: "pointer" }}
              onClick={() => handleNavigate("/ticket")}
            >
              <i
                className="fa-solid fa-magnifying-glass"
                style={{ color: "#ffffff" }}
              ></i>
            </div>
          </div>
        </div>
        <div style={{ width: "15%", display: "flex", justifyContent: "flex-end" }}>
          <div
            className={`${styles["search-icon"]} ${styles["desktop-search"]}`}
            style={{ cursor: "pointer" }}
            onClick={() => handleNavigate("/ticket")}
            title="Tìm chuyến xe"
          >
            <i
              className="fa-solid fa-magnifying-glass"
              style={{ color: "#ffffff" }}
            ></i>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
