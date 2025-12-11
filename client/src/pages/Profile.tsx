import { useEffect, useState } from "react";
import Swal from "sweetalert2";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../styles/profile.css";
import logo from "../assets/img/logoxin.png";

const API_URL = "http://localhost:8080";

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
};

function showError(message: string) {
  Swal.fire({
    icon: "error",
    title: "Thông báo",
    text: message,
    confirmButtonText: "OK",
  });
}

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

function getTodayString(): string {
  const today = new Date();
  const year = today.getFullYear();
  const month = (today.getMonth() + 1).toString().padStart(2, "0");
  const day = today.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function Profile() {
  const [userData, setUserData] = useState<User | null>(null);

  const [infoForm, setInfoForm] = useState({
    first_name: "",
    last_name: "",
    email: "",
    phone: "",
    status: "",
  });

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    const raw = localStorage.getItem("currentUser");
    if (!raw) {
      Swal.fire({
        icon: "warning",
        title: "Chưa đăng nhập",
        text: "Vui lòng đăng nhập trước khi xem hồ sơ.",
        confirmButtonText: "Đi tới trang đăng nhập",
      }).then(() => {
        window.location.href = "/login";
      });
      return;
    }

    let parsed: any;
    try {
      parsed = JSON.parse(raw);
    } catch {
      localStorage.removeItem("currentUser");
      Swal.fire({
        icon: "error",
        title: "Lỗi dữ liệu",
        text: "Không đọc được thông tin người dùng. Vui lòng đăng nhập lại.",
        confirmButtonText: "OK",
      }).then(() => {
        window.location.href = "/login";
      });
      return;
    }

    const userId = parsed.id as number;
    if (!userId) {
      Swal.fire({
        icon: "error",
        title: "Lỗi dữ liệu",
        text: "Không tìm thấy ID người dùng. Vui lòng đăng nhập lại.",
        confirmButtonText: "OK",
      }).then(() => {
        window.location.href = "/login";
      });
      return;
    }

    async function fetchUser() {
      try {
        const res = await fetch(`${API_URL}/users/${userId}`);
        if (!res.ok) {
          throw new Error("Không tìm thấy user");
        }
        const data = (await res.json()) as User;

        setUserData(data);
        setInfoForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          email: data.email || "",
          phone: data.phone || "",
          status: data.status || "",
        });
      } catch (error) {
        console.error("Lỗi load user profile", error);
        Swal.fire({
          icon: "error",
          title: "Lỗi",
          text: "Không tải được thông tin hồ sơ.",
          confirmButtonText: "OK",
        });
      }
    }

    fetchUser();
  }, []);

  function handleInfoChange(e: any) {
    const name = e.target.name as keyof typeof infoForm;
    const value = e.target.value as string;
    setInfoForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  function handlePasswordChange(e: any) {
    const name = e.target.name as keyof typeof passwordForm;
    const value = e.target.value as string;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  async function handleInfoSubmit(e: any) {
    e.preventDefault();
    if (!userData) return;

    const first_name = infoForm.first_name.trim();
    const last_name = infoForm.last_name.trim();
    const email = infoForm.email.trim();
    const phone = infoForm.phone.trim();
    const status = infoForm.status.trim() || "active";

    if (!first_name || !last_name || !email || !phone) {
      showError("Vui lòng điền đầy đủ thông tin!");
      return;
    }

    if (!isValidEmail(email)) {
      showError("Email không hợp lệ!");
      return;
    }

    if (!isValidPhone(phone)) {
      showError("Số điện thoại không hợp lệ (10 chữ số)!");
      return;
    }

    const bodyToSend: User = {
      ...userData,
      first_name,
      last_name,
      email,
      phone,
      status,
      updated_at: getTodayString(),
    };

    try {
      const res = await fetch(`${API_URL}/users/${userData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyToSend),
      });

      if (!res.ok) {
        showError("Cập nhật thông tin thất bại!");
        return;
      }

      setUserData(bodyToSend);

      // update currentUser trong localStorage cho đồng bộ
      const raw = localStorage.getItem("currentUser");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const updated = {
            ...parsed,
            first_name,
            last_name,
            email,
            phone,
            status,
          };
          localStorage.setItem("currentUser", JSON.stringify(updated));
        } catch {}
      }

      showSuccess("Cập nhật thông tin thành công!");
    } catch (error) {
      console.error("Lỗi cập nhật profile", error);
      showError("Có lỗi xảy ra khi cập nhật hồ sơ!");
    }
  }

  async function handlePasswordSubmit(e: any) {
    e.preventDefault();
    if (!userData) return;

    const oldPassword = passwordForm.oldPassword.trim();
    const newPassword = passwordForm.newPassword.trim();
    const confirmPassword = passwordForm.confirmPassword.trim();

    if (!oldPassword || !newPassword || !confirmPassword) {
      showError("Vui lòng nhập đầy đủ thông tin mật khẩu!");
      return;
    }

    if (oldPassword !== userData.password) {
      showError("Mật khẩu hiện tại không đúng!");
      return;
    }

    if (newPassword.length < 4) {
      showError("Mật khẩu mới phải có ít nhất 4 ký tự!");
      return;
    }

    if (newPassword !== confirmPassword) {
      showError("Xác nhận mật khẩu không khớp!");
      return;
    }

    if (newPassword === oldPassword) {
      showError("Mật khẩu mới không được trùng mật khẩu cũ!");
      return;
    }

    const bodyToSend: User = {
      ...userData,
      password: newPassword,
      updated_at: getTodayString(),
    };

    try {
      const res = await fetch(`${API_URL}/users/${userData.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(bodyToSend),
      });

      if (!res.ok) {
        showError("Đổi mật khẩu thất bại!");
        return;
      }

      setUserData(bodyToSend);
      setPasswordForm({
        oldPassword: "",
        newPassword: "",
        confirmPassword: "",
      });

      showSuccess("Đổi mật khẩu thành công!");
    } catch (error) {
      console.error("Lỗi đổi mật khẩu", error);
      showError("Có lỗi xảy ra khi đổi mật khẩu!");
    }
  }

  if (!userData) {
    return (
      <div className="profile-page-wrapper">
        <Header />
        <main className="profile-page">
          <p>Đang tải hồ sơ...</p>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="profile-page-wrapper">
      <Header />
      <main className="profile-page">
        <div className="profile-card">
          {/* CẬP NHẬT THÔNG TIN */}
          <section>
            <h2 className="profile-header">Hồ sơ cá nhân</h2>
            <p className="profile-subtitle">
              Cập nhật thông tin tài khoản của bạn.
            </p>
            <form onSubmit={handleInfoSubmit}>
              <div className="profile-form-group">
                <label className="profile-label" htmlFor="first_name">
                  First name
                </label>
                <input
                  id="first_name"
                  name="first_name"
                  className="profile-input"
                  type="text"
                  value={infoForm.first_name}
                  onChange={handleInfoChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="last_name">
                  Last name
                </label>
                <input
                  id="last_name"
                  name="last_name"
                  className="profile-input"
                  type="text"
                  value={infoForm.last_name}
                  onChange={handleInfoChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  name="email"
                  className="profile-input"
                  type="email"
                  value={infoForm.email}
                  onChange={handleInfoChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="phone">
                  Phone
                </label>
                <input
                  id="phone"
                  name="phone"
                  className="profile-input"
                  type="text"
                  value={infoForm.phone}
                  onChange={handleInfoChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="status">
                  Status
                </label>
                <input
                  id="status"
                  name="status"
                  className="profile-input"
                  type="text"
                  value={infoForm.status}
                  onChange={handleInfoChange}
                />
              </div>

              <button type="submit" className="profile-button-primary">
                Lưu thay đổi
              </button>
            </form>
          </section>

          {/* ĐỔI MẬT KHẨU */}
          <section>
            <h3 className="profile-section-title">Đổi mật khẩu</h3>
            <p className="profile-subtitle">
              Đảm bảo mật khẩu đủ mạnh để bảo vệ tài khoản của bạn.
            </p>
            <form onSubmit={handlePasswordSubmit}>
              <div className="profile-form-group">
                <label className="profile-label" htmlFor="oldPassword">
                  Mật khẩu hiện tại
                </label>
                <input
                  id="oldPassword"
                  name="oldPassword"
                  className="profile-input"
                  type="password"
                  value={passwordForm.oldPassword}
                  onChange={handlePasswordChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="newPassword">
                  Mật khẩu mới
                </label>
                <input
                  id="newPassword"
                  name="newPassword"
                  className="profile-input"
                  type="password"
                  value={passwordForm.newPassword}
                  onChange={handlePasswordChange}
                />
              </div>

              <div className="profile-form-group">
                <label className="profile-label" htmlFor="confirmPassword">
                  Xác nhận mật khẩu mới
                </label>
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  className="profile-input"
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={handlePasswordChange}
                />
              </div>

              <button type="submit" className="profile-button-secondary">
                Đổi mật khẩu
              </button>
              <img src={logo} alt="VivuToday" className="auth-logo" />
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Profile;
