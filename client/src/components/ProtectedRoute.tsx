import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import Swal from "sweetalert2";

type Props = {
  children: React.ReactNode;
};

export default function ProtectedRoute({ children }: Props) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    try {
      const raw = localStorage.getItem("currentUser");
      if (!raw) {
        Swal.fire({
          icon: "warning",
          title: "Bị chặn",
          text: "Bạn không có quyền truy cập",
        });
        navigate("/login", { replace: true });
        return;
      }
      const user = JSON.parse(raw);
      const role = user && user.role ? String(user.role).toLowerCase() : "";
      if (role !== "admin") {
        Swal.fire({
          icon: "warning",
          title: "Bị chặn",
          text: "Bạn không có quyền truy cập",
        });
        navigate("/login", { replace: true });
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (err) {
      // on parse error or unexpected, redirect to login
      try {
        Swal.fire({
          icon: "warning",
          title: "Bị chặn",
          text: "Bạn không có quyền truy cập",
        });
        // eslint-disable-next-line no-empty
      } catch {}
      navigate("/login", { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  return <>{children}</>;
}
