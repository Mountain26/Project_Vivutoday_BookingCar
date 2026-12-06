import styles from "../styles/Header.module.css";
import logo from "../assets/img/goviet-logo.webp";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useRef, useState } from "react";

function Header() {
  const location = useLocation();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [currentUser, setCurrentUser] = useState<any>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("currentUser");
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setCurrentUser(JSON.parse(raw));
      else setCurrentUser(null);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      setCurrentUser(null);
    }
  }, []);

  // Listen for currentUser changes from other parts of the app
  useEffect(() => {
    function onCustom(e: Event) {
      const ev = e as CustomEvent;
      setCurrentUser(ev.detail || null);
    }

    function onStorage(e: StorageEvent) {
      if (e.key === "currentUser") {
        try {
          if (e.newValue) setCurrentUser(JSON.parse(e.newValue));
          else setCurrentUser(null);
        } catch {
          setCurrentUser(null);
        }
      }
    }

    window.addEventListener("currentUserChanged", onCustom as EventListener);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(
        "currentUserChanged",
        onCustom as EventListener
      );
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      const el = containerRef.current;
      if (!el) return;
      if (e.target instanceof Node && !el.contains(e.target)) {
        setDropdownOpen(false);
      }
    }
    const onEscape = (event: KeyboardEvent) => { if (event.key === "Escape") { setMenuOpen(false); setDropdownOpen(false); } };
    document.addEventListener("keydown", onEscape);
    document.addEventListener("mousedown", handleDocClick);
    return () => { document.removeEventListener("keydown", onEscape); document.removeEventListener("mousedown", handleDocClick); };
  }, []);

  function handleAvatarClick() {
    setDropdownOpen((v) => !v);
  }

  function handleGoProfile() {
    setDropdownOpen(false);
    navigate("/profile");
  }

  function handleLogout() {
    localStorage.removeItem("currentUser");
    localStorage.removeItem("authToken");
    setCurrentUser(null);
    setDropdownOpen(false);
    navigate("/login");
  }

  function handleGoLogin() {
    setDropdownOpen(false);
    navigate("/login");
  }

  return (
    <header className={styles.siteHeader}>
      <input type="checkbox" id="menu-toggle" className={styles.menuToggle} checked={menuOpen} onChange={e => setMenuOpen(e.target.checked)} />
      <div className={styles.background}>
        <div className={styles["top-bar"]}>
          <div className={styles.slogan}>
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
        <div style={{ width: "10%" }}>
          <img src={logo} alt="GoViet – Đặt vé xe" className={styles.logo} />
        </div>
        <button type="button" onClick={() => setMenuOpen(value => !value)} aria-expanded={menuOpen} aria-label="Mở menu điều hướng" className={styles["hamburger-menu"]}>
          <i className="fa-solid fa-bars" style={{ color: "#1190D4" }}></i>
        </button>

        <div className={styles.navWrapper}>
          <label htmlFor="menu-toggle" className={styles.overlay}></label>
          <div className={styles["nav-links"]}>
            <div className={styles.mobileHeader}>
              <Link to="/ticket" style={{ color: 'white' }}>Tìm chuyến xe</Link>
              <i
                className="fa-solid fa-magnifying-glass"
                style={{ color: "#FFA901" }}
              ></i>
            </div>
            <ul className={styles.UlHeader}>
              <li
                className={
                  location.pathname === "/homepage" ||
                  location.pathname === "/ticket"
                    ? styles["this-page"]
                    : ""
                }
              >
                <Link to="/homepage">
                  <label htmlFor="menu-toggle">TRANG CHỦ</label>
                </Link>
              </li>
              <li
                className={
                  location.pathname === "/introduce" ? styles["this-page"] : ""
                }
              >
                <Link to="/introduce">
                  <label htmlFor="menu-toggle">GIỚI THIỆU</label>
                </Link>
              </li>
              <li
                className={
                  location.pathname === "/information"
                    ? styles["this-page"]
                    : ""
                }
              >
                <Link to="/information">
                  <label htmlFor="menu-toggle">THÔNG TIN NHÀ XE</label>
                </Link>
              </li>
              <li
                className={
                  location.pathname === "/station" ? styles["this-page"] : ""
                }
              >
                <Link to="/station">
                  <label htmlFor="menu-toggle">BẾN XE</label>
                </Link>
              </li>
              <li
                className={
                  location.pathname === "/routes" ? styles["this-page"] : ""
                }
              >
                <Link to="/routes">
                  <label htmlFor="menu-toggle">TUYẾN ĐƯỜNG</label>
                </Link>
              </li>
              <li
                className={
                  location.pathname === "/check-ticket"
                    ? styles["this-page"]
                    : ""
                }
              >
                <Link to="/check-ticket">
                  <label htmlFor="menu-toggle">KIỂM TRA VÉ</label>
                </Link>
              </li>
              <li><Link to="/news">CẨM NANG</Link></li>
            </ul>
            <div
              className={`${styles["search-icon"]} ${styles["mobile-search"]}`}
            >
              <Link to="/ticket" aria-label="Tìm chuyến xe">
                <i
                  className="fa-solid fa-magnifying-glass"
                  style={{ color: "#ffffff" }}
                ></i>
              </Link>
            </div>
          </div>
        </div>
        <div
          style={{
            width: "15%",
            display: "flex",
            justifyContent: "flex-end",
            alignItems: "center",
          }}
          ref={containerRef}
        >
          <div
            className={`${styles["search-icon"]} ${styles["desktop-search"]}`}
            style={{ marginRight: 12 }}
          >
            <Link to="/ticket" aria-label="Tìm chuyến xe">
              <i
                className="fa-solid fa-magnifying-glass"
                style={{ color: "#ffffff" }}
              ></i>
            </Link>
          </div>

          <div className={styles.avatarWrapper}>
            <button
              type="button"
              className={styles.avatarButton}
              onClick={handleAvatarClick}
              aria-haspopup="true"
              aria-expanded={dropdownOpen}
            >
              {currentUser ? (
                currentUser.avatar ? (
                  <img
                    src={currentUser.avatar}
                    alt="avatar"
                    className={styles.avatarImgSmall}
                  />
                ) : (
                  <div className={styles.avatarCircle}>
                    {(
                      (currentUser.first_name || "") +
                      " " +
                      (currentUser.last_name || "")
                    ).trim() ? (
                      <span>
                        {currentUser.first_name
                          ? currentUser.first_name.charAt(0).toUpperCase()
                          : "U"}
                        {currentUser.last_name
                          ? currentUser.last_name.charAt(0).toUpperCase()
                          : ""}
                      </span>
                    ) : (
                      <i className="fa-solid fa-user"></i>
                    )}
                  </div>
                )
              ) : (
                <div className={styles.avatarCircle}>
                  <i className="fa-solid fa-user"></i>
                </div>
              )}
            </button>

            {dropdownOpen && (
              <div className={styles.dropdownMenu} role="menu">
                {currentUser ? (
                  <>
                    <div className={styles.dropdownHeader}>
                      <div className={styles.avatarLarge}>
                        {currentUser.avatar ? (
                          <img
                            src={currentUser.avatar}
                            alt="avatar large"
                            className={styles.avatarImgLarge}
                          />
                        ) : (
                          <>
                            {currentUser.first_name
                              ? currentUser.first_name.charAt(0).toUpperCase()
                              : "U"}
                            {currentUser.last_name
                              ? currentUser.last_name.charAt(0).toUpperCase()
                              : ""}
                          </>
                        )}
                      </div>
                      <div className={styles.userInfo}>
                        <div className={styles.userName}>
                          {currentUser.first_name} {currentUser.last_name}
                        </div>
                        <div className={styles.userEmail}>
                          {currentUser.email}
                        </div>
                      </div>
                    </div>
                    <button
                      className={styles.dropdownItem}
                      onClick={handleGoProfile}
                    >
                      Thông tin
                    </button>
                    <button
                      className={styles.dropdownItem}
                      onClick={handleLogout}
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <button
                    className={styles.dropdownItem}
                    onClick={handleGoLogin}
                  >
                    Đăng nhập
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;
