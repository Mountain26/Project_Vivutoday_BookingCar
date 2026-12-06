const nodemailer = require("nodemailer");
const { fail } = require("./booking");

function ensureOtpDelivery() {
  if (
    process.env.OTP_DEV_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  )
    return "development";
  if (!process.env.SMTP_HOST || !process.env.SMTP_FROM)
    fail(
      503,
      "Chức năng gửi mã chưa được cấu hình. Vui lòng dùng đăng nhập bằng mật khẩu hoặc liên hệ đơn vị vận hành.",
    );
  return "smtp";
}

async function deliverOtp(email, otp) {
  if (ensureOtpDelivery() === "development") return { mockOtp: otp };
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    ...(process.env.SMTP_USER
      ? {
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASSWORD,
          },
        }
      : {}),
  });
  await transport.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: "Mã xác thực Vivutoday",
    text: `Mã xác thực của bạn: ${otp}. Mã có hiệu lực trong 5 phút. Không chia sẻ mã này với người khác.`,
  });
  return {};
}
module.exports = { ensureOtpDelivery, deliverOtp };
