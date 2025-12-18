import { useEffect, useState, useRef } from "react";
import Swal from "sweetalert2";
import Header from "../components/Header";
import Footer from "../components/Footer";
import "../styles/profile.css";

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
  avatar?: string;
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

  // Avatar states
  const [avatarUrl, setAvatarUrl] = useState<string>("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const previousObjectUrlRef = useRef<string | null>(null);

  const [passwordForm, setPasswordForm] = useState({
    oldPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showOldPassword, setShowOldPassword] = useState(false);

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

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
        // set avatar if có
        if (data.avatar) {
          setAvatarUrl(data.avatar);
        }
        setInfoForm({
          first_name: data.first_name || "",
          last_name: data.last_name || "",
          email: data.email || "",
          phone: data.phone || "",
          status: data.status || "",
        });
        // Prefill current password so user can see it and use when changing
        setPasswordForm({
          oldPassword: data.password || "",
          newPassword: "",
          confirmPassword: "",
        });
        setShowOldPassword(false);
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleInfoChange(e: any) {
    const name = e.target.name as keyof typeof infoForm;
    const value = e.target.value as string;
    setInfoForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleFileChange(e: any) {
    const f = e.target.files && e.target.files[0];
    if (f) {
      // revoke previous object URL if any
      if (previousObjectUrlRef.current) {
        try {
          URL.revokeObjectURL(previousObjectUrlRef.current);
          // eslint-disable-next-line no-empty
        } catch {}
        previousObjectUrlRef.current = null;
      }

      setSelectedFile(f);
      // preview locally
      const url = URL.createObjectURL(f);
      previousObjectUrlRef.current = url;
      setAvatarUrl(url);
    }
  }

  async function uploadToCloudinary(file: File) {
    setIsUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      form.append(
        "upload_preset",
        import.meta.env.VITE_CLOUD_UPLOAD_PRESET || ""
      );

      const cloudUrl = import.meta.env.VITE_CLOUD_API || "";
      const res = await fetch(cloudUrl, {
        method: "POST",
        body: form,
      });

      if (!res.ok) {
        throw new Error("Upload thất bại");
      }

      const json = await res.json();
      return json.secure_url as string;
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSaveAvatar() {
    if (!userData) return;

    try {
      let finalUrl = avatarUrl;

      if (selectedFile) {
        const uploaded = await uploadToCloudinary(selectedFile);
        if (!uploaded) {
          showError("Không upload được ảnh lên server");
          return;
        }
        finalUrl = uploaded;
      }

      const bodyToSend: User = {
        ...userData,
        avatar: finalUrl,
        updated_at: getTodayString(),
      };

      const res = await fetch(`${API_URL}/users/${userData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyToSend),
      });

      if (!res.ok) {
        showError("Lưu ảnh đại diện thất bại");
        return;
      }

      setUserData(bodyToSend);
      // if we used a local object URL for preview, revoke it now
      if (previousObjectUrlRef.current) {
        try {
          URL.revokeObjectURL(previousObjectUrlRef.current);
          // eslint-disable-next-line no-empty
        } catch {}
        previousObjectUrlRef.current = null;
      }
      setSelectedFile(null);

      const raw = localStorage.getItem("currentUser");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const updated = { ...parsed, avatar: finalUrl };
          localStorage.setItem("currentUser", JSON.stringify(updated));
          try {
            window.dispatchEvent(
              new CustomEvent("currentUserChanged", { detail: updated })
            );
            // eslint-disable-next-line no-empty
          } catch {}
          // eslint-disable-next-line no-empty
        } catch {}
      }

      showSuccess("Ảnh đại diện đã được cập nhật");
    } catch (error) {
      console.error("Lỗi avatar", error);
      showError("Có lỗi xảy ra khi cập nhật ảnh đại diện");
    }
  }

  async function handleRemoveAvatar() {
    if (!userData) return;
    try {
      const bodyToSend: User = {
        ...userData,
        avatar: "",
        updated_at: getTodayString(),
      };

      const res = await fetch(`${API_URL}/users/${userData.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyToSend),
      });

      if (!res.ok) {
        showError("Xóa ảnh thất bại");
        return;
      }

      setUserData(bodyToSend);
      setAvatarUrl("");
      if (previousObjectUrlRef.current) {
        try {
          URL.revokeObjectURL(previousObjectUrlRef.current);
          // eslint-disable-next-line no-empty
        } catch {}
        previousObjectUrlRef.current = null;
      }
      setSelectedFile(null);

      const raw = localStorage.getItem("currentUser");
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          const updated = { ...parsed, avatar: "" };
          localStorage.setItem("currentUser", JSON.stringify(updated));
          try {
            window.dispatchEvent(
              new CustomEvent("currentUserChanged", { detail: updated })
            );
            // eslint-disable-next-line no-empty
          } catch {}
          // eslint-disable-next-line no-empty
        } catch {}
      }

      showSuccess("Ảnh đại diện đã được xóa");
    } catch (error) {
      console.error("Lỗi xóa avatar", error);
      showError("Có lỗi xảy ra khi xóa ảnh đại diện");
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handlePasswordChange(e: any) {
    const name = e.target.name as keyof typeof passwordForm;
    const value = e.target.value as string;
    setPasswordForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
          try {
            window.dispatchEvent(
              new CustomEvent("currentUserChanged", { detail: updated })
            );
            // eslint-disable-next-line no-empty
          } catch {}
          // eslint-disable-next-line no-empty
        } catch {}
      }

      showSuccess("Cập nhật thông tin thành công!");
    } catch (error) {
      console.error("Lỗi cập nhật profile", error);
      showError("Có lỗi xảy ra khi cập nhật hồ sơ!");
    }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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
          {/* ẢNH ĐẠI DIỆN */}
          <section>
            <h3 className="profile-section-title">Ảnh đại diện</h3>
            <div className="avatar-section">
              <div className="avatar-preview">
                <img
                  src={
                    avatarUrl && avatarUrl !== ""
                      ? avatarUrl
                      : "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='120' height='120'><rect width='120' height='120' fill='%23f3f4f6' rx='8'/><text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' fill='%23737482' font-size='14'>No avatar</text></svg>"
                  }
                  alt="Ảnh đại diện"
                  style={{
                    width: 120,
                    height: 120,
                    borderRadius: 8,
                    objectFit: "cover",
                    cursor: "pointer",
                  }}
                  onClick={() =>
                    fileInputRef.current && fileInputRef.current.click()
                  }
                />
              </div>

              <div className="avatar-controls">
                <input
                  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
                  //@ts-ignore
                  ref={(el) => (fileInputRef.current = el)}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{ display: "none" }}
                />
                <div style={{ marginTop: 8 }}>
                  <button
                    type="button"
                    className="profile-button-primary"
                    onClick={handleSaveAvatar}
                    disabled={isUploading}
                  >
                    {isUploading ? "Đang upload..." : "Lưu ảnh"}
                  </button>
                  <button
                    type="button"
                    className="profile-button-secondary"
                    onClick={handleRemoveAvatar}
                    style={{
                      marginLeft: 0,
                      padding: "10px",
                      backgroundColor: "#ef4444",
                      color: "white",
                    }}
                  >
                    Xóa ảnh
                  </button>
                </div>
              </div>
            </div>
          </section>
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
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <input
                    id="oldPassword"
                    name="oldPassword"
                    className="profile-input"
                    type={showOldPassword ? "text" : "password"}
                    value={passwordForm.oldPassword}
                    onChange={handlePasswordChange}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowOldPassword((v) => !v)}
                    aria-label={
                      showOldPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"
                    }
                    style={{
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      fontSize: 18,
                      color: "#374151",
                    }}
                  >
                    {showOldPassword ? (
                      <i className="fa-regular fa-eye-slash" />
                    ) : (
                      <i className="fa-regular fa-eye" />
                    )}
                  </button>
                </div>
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

              <button
                type="submit"
                className="profile-button-secondary"
                style={{ backgroundColor: "#ef4444", color: "white" }}
              >
                Đổi mật khẩu
              </button>
            </form>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export default Profile;
