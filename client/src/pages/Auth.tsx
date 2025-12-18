import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import "../styles/login.css";
import logo from "../assets/img/icon_vivutoday.png"; // logo VivuToday
import mockAuth from "../api/mockAuth";
import OTPInput from "../components/OTPInput";

const API_URL = "http://localhost:8080"; // đổi port nếu json-server chạy khác

type User = {
  id: number;
  first_name: string;
  last_name: string;
  email: string;
  password: string;
  phone: string;
  status: string;
  created_at: string;
  updated_at: string;
  avatar?: string;
};

type UserRole = {
  id: number;
  user_id: number;
  role_id: number;
};

type Role = {
  id: number;
  role_name: string;
};

// ================== HÀM DÙNG CHUNG ==================

function showSuccess(message: string) {
  Swal.fire({
    icon: "success",
    title: "Thành công",
    text: message,
    confirmButtonText: "OK",
  });
}

function isValidPhone(phone: string): boolean {
  if (phone.length !== 10) return false;
  for (let i = 0; i < phone.length; i++) {
    const ch = phone[i];
    if (ch < "0" || ch > "9") {
      return false;
    }
  }
  return true;
}

function isValidEmail(email: string): boolean {
  const atIndex = email.indexOf("@");
  const dotIndex = email.lastIndexOf(".");

  if (atIndex <= 0) return false;
  if (dotIndex <= atIndex + 1) return false;
  if (dotIndex >= email.length - 1) return false;

  return true;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getTodayString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = (today.getMonth() + 1).toString().padStart(2, "0");
  const day = today.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

// ================== COMPONENT AUTH ==================

function Auth() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);

  // login
  const [loginIdentifier, setLoginIdentifier] = useState(""); // email hoặc phone
  const [loginPassword, setLoginPassword] = useState("");
  const [loginErrors, setLoginErrors] = useState({
    identifier: "",
    password: "",
    general: "",
  });

  // register
  const [registerData, setRegisterData] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone: "",
  });

  const [registerErrors, setRegisterErrors] = useState({
    first_name: "",
    last_name: "",
    email: "",
    password: "",
    phone: "",
    general: "",
  });

  // giữ users trong state để check trùng email/phone, không lưu localStorage
  const [users, setUsers] = useState<User[]>([]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      const res = await fetch(`${API_URL}/users`);
      const data = (await res.json()) as User[];
      if (Array.isArray(data)) {
        setUsers(data);
      }
    } catch (error) {
      console.error("Lỗi load users", error);
      setUsers([]);
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleRegisterChange(e: any) {
    const name = e.target.name as keyof typeof registerData;
    const value = e.target.value as string;
    setRegisterData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // clear lỗi của field đang sửa
    setRegisterErrors((prev) => ({
      ...prev,
      [name]: "",
      general: "",
    }));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function handleRegisterSubmit(e: any) {
    e.preventDefault();

    const first_name = registerData.first_name.trim();
    const last_name = registerData.last_name.trim();
    const email = registerData.email.trim();
    const password = registerData.password.trim();
    const phone = registerData.phone.trim();

    const newErrors = {
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      phone: "",
      general: "",
    };

    if (!first_name) newErrors.first_name = "Vui lòng nhập First Name";
    if (!last_name) newErrors.last_name = "Vui lòng nhập Last Name";
    if (!email) newErrors.email = "Vui lòng nhập Email";
    if (!password) newErrors.password = "Vui lòng nhập Password";
    if (!phone) newErrors.phone = "Vui lòng nhập số điện thoại";

    if (email && !isValidEmail(email)) {
      newErrors.email = "Email không hợp lệ!";
    }

    if (phone && !isValidPhone(phone)) {
      newErrors.phone = "Số điện thoại không hợp lệ (10 chữ số)!";
    }

    if (users.some((u) => u.email === email)) {
      newErrors.email = "Email đã được sử dụng!";
    }

    if (users.some((u) => u.phone === phone)) {
      newErrors.phone = "Số điện thoại đã được sử dụng!";
    }

    const hasError = Object.values(newErrors).some((msg) => msg !== "");
    if (hasError) {
      setRegisterErrors(newErrors);
      return;
    }

    try {
      // use client-side mockAuth to create user and return mock OTP
      const res = await mockAuth.registerWithOtp({
        first_name,
        last_name,
        email,
        phone,
        password,
      });

      if (!res.success) {
        setRegisterErrors((prev) => ({
          ...prev,
          general: res.message || "Đăng ký thất bại",
        }));
        return;
      }

      // Don't create user yet — mockAuth now keeps pending registration and
      // returns an OTP. Show OTP modal and wait for verification which will
      // create the user on the server.
      setRegisterOtpMock(res.mockOtp || "");
      setRegisterIdentifier(email || phone);
      setRegisterOtpError("");
      setShowRegisterOtpModal(true);
    } catch (error) {
      console.error("Lỗi đăng ký", error);
      setRegisterErrors((prev) => ({
        ...prev,
        general: "Có lỗi xảy ra khi đăng ký!",
      }));
    }
  }

  async function getUserRoleName(userId: number): Promise<string> {
    try {
      const resUserRole = await fetch(`${API_URL}/user_role?user_id=${userId}`);
      const links = (await resUserRole.json()) as UserRole[];

      if (!Array.isArray(links) || links.length === 0) {
        return "customer";
      }

      const mainLink = links[0];
      const resRole = await fetch(`${API_URL}/roles/${mainLink.role_id}`);
      const role = (await resRole.json()) as Role;
      if (role && role.role_name) {
        return role.role_name;
      }
      return "customer";
    } catch (error) {
      console.error("Lỗi lấy role", error);
      return "customer";
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  async function handleLoginSubmit(e: any) {
    e.preventDefault();

    const identifier = loginIdentifier.trim();
    const password = loginPassword.trim();

    const newErrors = {
      identifier: "",
      password: "",
      general: "",
    };

    if (!identifier) {
      newErrors.identifier = "Vui lòng nhập Email hoặc Số điện thoại!";
    }
    if (!password) {
      newErrors.password = "Vui lòng nhập mật khẩu!";
    }

    if (newErrors.identifier || newErrors.password) {
      setLoginErrors(newErrors);
      return;
    }

    try {
      const res = await fetch(`${API_URL}/users`);
      const data = (await res.json()) as User[];

      const user = data.find(
        (u) => u.email === identifier || u.phone === identifier
      );

      if (!user) {
        setLoginErrors({
          identifier: "Tài khoản không tồn tại!",
          password: "",
          general: "",
        });
        return;
      }

      if (user.password !== password) {
        setLoginErrors({
          identifier: "",
          password: "Mật khẩu không đúng!",
          general: "",
        });
        return;
      }

      const roleName = await getUserRoleName(user.id);

      showSuccess("Đăng nhập thành công!");

      // chỉ lưu thông tin phiên hiện tại, không lưu danh sách user
      localStorage.setItem(
        "currentUser",
        JSON.stringify({
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          phone: user.phone,
          status: user.status,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          avatar: (user as any).avatar || "",
          role: roleName,
        })
      );
      try {
        const obj = {
          id: user.id,
          first_name: user.first_name,
          last_name: user.last_name,
          email: user.email,
          phone: user.phone,
          status: user.status,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          avatar: (user as any).avatar || "",
          role: roleName,
        };
        window.dispatchEvent(
          new CustomEvent("currentUserChanged", { detail: obj })
        );
      } catch {
        /* empty */
      }

      setLoginIdentifier("");
      setLoginPassword("");
      setLoginErrors({
        identifier: "",
        password: "",
        general: "",
      });

      setTimeout(() => {
        if (roleName === "admin") {
          window.location.href = "/admin";
        } else {
          window.location.href = "http://localhost:5173/homepage";
        }
      }, 800);
    } catch (error) {
      console.error("Lỗi đăng nhập", error);
      setLoginErrors({
        identifier: "",
        password: "",
        general: "Có lỗi xảy ra khi đăng nhập!",
      });
    }
  }

  // OTP login flow
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [otpMock, setOtpMock] = useState("");
  const [otpError, setOtpError] = useState("");
  // OTP register flow
  const [showRegisterOtpModal, setShowRegisterOtpModal] = useState(false);
  const [registerOtpMock, setRegisterOtpMock] = useState("");
  const [registerOtpError, setRegisterOtpError] = useState("");
  const [registerIdentifier, setRegisterIdentifier] = useState("");

  async function handleSendOtp() {
    const identifier = loginIdentifier.trim();
    if (!identifier) {
      setLoginErrors((prev) => ({
        ...prev,
        identifier: "Nhập email hoặc phone trước",
      }));
      return;
    }
    const res = await mockAuth.sendOtp(identifier);
    if (!res.success) {
      setLoginErrors((prev) => ({
        ...prev,
        general: res.message || "Gửi OTP thất bại",
      }));
      return;
    }
    // show mock OTP for developer (only client-side mock)
    setOtpMock(res.mockOtp || "");
    setOtpError("");
    setShowOtpModal(true);
    // also show a small alert to user that OTP sent
    showSuccess("OTP đã được gửi (mock)");
  }

  async function handleOtpComplete(code: string) {
    const identifier = loginIdentifier.trim();
    const v = await mockAuth.verifyOtp(identifier, code);
    if (!v.success) {
      setOtpError(v.message || "OTP không đúng");
      return;
    }
    const user = v.user!;
    const roleName = await getUserRoleName(user.id);

    localStorage.setItem(
      "currentUser",
      JSON.stringify({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        avatar: (user as any).avatar || "",
        role: roleName,
      })
    );

    try {
      const obj = {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        avatar: (user as any).avatar || "",
        role: roleName,
      };
      window.dispatchEvent(
        new CustomEvent("currentUserChanged", { detail: obj })
      );
      // eslint-disable-next-line no-empty
    } catch {}

    showSuccess("Đăng nhập bằng OTP thành công");
    setShowOtpModal(false);
    setOtpMock("");
    setTimeout(() => {
      if (roleName === "admin") window.location.href = "/admin";
      else window.location.href = "http://localhost:5173/homepage";
    }, 700);
  }

  function handleOtpCancel() {
    setShowOtpModal(false);
    setOtpMock("");
    setOtpError("");
  }

  async function handleRegisterOtpComplete(code: string) {
    const identifier = registerIdentifier;
    const v = await mockAuth.verifyOtp(identifier, code);
    if (!v.success) {
      setRegisterOtpError(v.message || "OTP không đúng");
      return;
    }
    const user = v.user!;
    const roleName = await getUserRoleName(user.id);

    localStorage.setItem(
      "currentUser",
      JSON.stringify({
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        avatar: (user as any).avatar || "",
        role: roleName,
      })
    );

    try {
      const obj = {
        id: user.id,
        first_name: user.first_name,
        last_name: user.last_name,
        email: user.email,
        phone: user.phone,
        status: user.status,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        avatar: (user as any).avatar || "",
        role: roleName,
      };
      window.dispatchEvent(
        new CustomEvent("currentUserChanged", { detail: obj })
      );
      // eslint-disable-next-line no-empty
    } catch {}

    showSuccess("Đăng ký và xác thực OTP thành công");
    setShowRegisterOtpModal(false);
    setRegisterOtpMock("");
    setRegisterOtpError("");
    setRegisterData({
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      phone: "",
    });

    setTimeout(() => {
      if (roleName === "admin") window.location.href = "/admin";
      else window.location.href = "http://localhost:5173/homepage";
    }, 700);
  }

  function handleRegisterOtpCancel() {
    setShowRegisterOtpModal(false);
    setRegisterOtpMock("");
    setRegisterOtpError("");
    try {
      // cancel pending registration on mockAuth so stale pending entries are removed
      // eslint-disable-next-line @typescript-eslint/ban-ts-comment
      // @ts-ignore
      mockAuth.cancelPending(registerIdentifier);
      // eslint-disable-next-line no-empty
    } catch {}
  }

  const containerClassName = `container${isRegisterMode ? " active" : ""}`;

  function handleSwitchToRegister() {
    setIsRegisterMode(true);
    setLoginErrors({
      identifier: "",
      password: "",
      general: "",
    });
  }

  function handleSwitchToLogin() {
    setIsRegisterMode(false);
    setRegisterErrors({
      first_name: "",
      last_name: "",
      email: "",
      password: "",
      phone: "",
      general: "",
    });
  }

  return (
    <div className="auth-page">
      <div className={containerClassName}>
        {/* LOGIN FORM */}
        <div className="form-box login">
          <form onSubmit={handleLoginSubmit}>
            <h1>Login</h1>
            <div className="input-box">
              <input
                type="text"
                placeholder="Email hoặc Số điện thoại"
                className={loginErrors.identifier ? "input-error" : ""}
                value={loginIdentifier}
                onChange={(e) => {
                  setLoginIdentifier(e.target.value);
                  setLoginErrors((prev) => ({
                    ...prev,
                    identifier: "",
                    general: "",
                  }));
                }}
              />
              <i className="fa-solid fa-user" />
              {loginErrors.identifier && (
                <p className="error-text">{loginErrors.identifier}</p>
              )}
            </div>
            <div className="input-box">
              <input
                type="password"
                placeholder="Password"
                className={loginErrors.password ? "input-error" : ""}
                value={loginPassword}
                onChange={(e) => {
                  setLoginPassword(e.target.value);
                  setLoginErrors((prev) => ({
                    ...prev,
                    password: "",
                    general: "",
                  }));
                }}
              />
              <i className="fa-solid fa-lock" />
              {loginErrors.password && (
                <p className="error-text">{loginErrors.password}</p>
              )}
            </div>
            <div className="forgot-link">
              <a href="#">Forgot Password?</a>
            </div>
            <button type="submit" className="btn">
              Login
            </button>
            <button
              type="button"
              className="btn"
              style={{ marginTop: 8, background: "#0ea5e9" }}
              onClick={handleSendOtp}
            >
              Login với OTP
            </button>
            {loginErrors.general && (
              <p className="error-text">{loginErrors.general}</p>
            )}
            <p>or login with social platforms</p>
            <div className="social-icons">
              <a href="#">
                <i className="fa-brands fa-google" />
              </a>
              <a href="#">
                <i className="fa-brands fa-facebook" />
              </a>
              <a href="#">
                <i className="fa-brands fa-github" />
              </a>
              <a href="#">
                <i className="fa-brands fa-linkedin" />
              </a>
            </div>
          </form>
        </div>

        {/* REGISTER FORM */}
        <div className="form-box register">
          <form onSubmit={handleRegisterSubmit}>
            <h1>Registration</h1>

            <div className="input-box">
              <input
                name="first_name"
                type="text"
                placeholder="First Name"
                className={registerErrors.first_name ? "input-error" : ""}
                value={registerData.first_name}
                onChange={handleRegisterChange}
              />
              <i className="fa-solid fa-user" />
              {registerErrors.first_name && (
                <p className="error-text">{registerErrors.first_name}</p>
              )}
            </div>

            <div className="input-box">
              <input
                name="last_name"
                type="text"
                placeholder="Last Name"
                className={registerErrors.last_name ? "input-error" : ""}
                value={registerData.last_name}
                onChange={handleRegisterChange}
              />
              <i className="fa-solid fa-user" />
              {registerErrors.last_name && (
                <p className="error-text">{registerErrors.last_name}</p>
              )}
            </div>

            <div className="input-box">
              <input
                name="email"
                type="email"
                placeholder="Email"
                className={registerErrors.email ? "input-error" : ""}
                value={registerData.email}
                onChange={handleRegisterChange}
              />
              <i className="fa-solid fa-envelope" />
              {registerErrors.email && (
                <p className="error-text">{registerErrors.email}</p>
              )}
            </div>

            <div className="input-box">
              <input
                name="password"
                type="password"
                placeholder="Password"
                className={registerErrors.password ? "input-error" : ""}
                value={registerData.password}
                onChange={handleRegisterChange}
              />
              <i className="fa-solid fa-lock" />
              {registerErrors.password && (
                <p className="error-text">{registerErrors.password}</p>
              )}
            </div>

            <div className="input-box">
              <input
                name="phone"
                type="text"
                placeholder="Phone Number"
                className={registerErrors.phone ? "input-error" : ""}
                value={registerData.phone}
                onChange={handleRegisterChange}
              />
              <i className="fa-solid fa-phone" />
              {registerErrors.phone && (
                <p className="error-text">{registerErrors.phone}</p>
              )}
            </div>

            <button type="submit" className="btn">
              Register
            </button>
            {registerErrors.general && (
              <p className="error-text">{registerErrors.general}</p>
            )}
          </form>
        </div>

        {/* TOGGLE BOX */}
        <div className="toggle-box">
          <div className="toggle-panel toggle-left">
            <img src={logo} alt="VivuToday" className="auth-logo" />
            <h1>Hello, Welcome!</h1>
            <p>Don't have an account?</p>
            <button
              type="button"
              className="btn register-btn"
              onClick={handleSwitchToRegister}
            >
              Register
            </button>
          </div>

          <div className="toggle-panel toggle-right">
            {/* LOGO VIVUTODAY PHÍA TRÊN WELCOME BACK */}
            <img src={logo} alt="VivuToday" className="auth-logo" />
            <h1>Welcome Back!</h1>
            <p>Already have an account?</p>
            <button
              type="button"
              className="btn login-btn"
              onClick={handleSwitchToLogin}
            >
              Login
            </button>
          </div>
        </div>
      </div>
      {showOtpModal && (
        <div
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 24,
              borderRadius: 8,
              width: 420,
            }}
          >
            <h3>Nhập mã OTP</h3>
            <p style={{ color: "#555" }}>
              Mã đã gửi tới: <strong>{loginIdentifier}</strong>
            </p>
            {otpMock && (
              <p style={{ color: "#666" }}>
                Mock OTP (dev): <strong>{otpMock}</strong>
              </p>
            )}
            <OTPInput
              length={6}
              onComplete={(code) => handleOtpComplete(code)}
              onCancel={() => handleOtpCancel()}
            />
            {otpError && <p style={{ color: "#b91c1c" }}>{otpError}</p>}
          </div>
        </div>
      )}
      {showRegisterOtpModal && (
        <div
          style={{
            position: "fixed",
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            background: "rgba(0,0,0,0.4)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <div
            style={{
              background: "#fff",
              padding: 24,
              borderRadius: 8,
              width: 420,
            }}
          >
            <h3>Xác thực OTP đăng ký</h3>
            <p style={{ color: "#555" }}>
              Mã đã gửi tới: <strong>{registerIdentifier}</strong>
            </p>
            {registerOtpMock && (
              <p style={{ color: "#666" }}>
                Mock OTP (dev): <strong>{registerOtpMock}</strong>
              </p>
            )}
            <OTPInput
              length={6}
              onComplete={(code) => handleRegisterOtpComplete(code)}
              onCancel={() => handleRegisterOtpCancel()}
            />
            {registerOtpError && (
              <p style={{ color: "#b91c1c" }}>{registerOtpError}</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Auth;
