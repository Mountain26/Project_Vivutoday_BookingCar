import { extraArticles } from "./extraArticles";
export type Article = {
  slug: string;
  title: string;
  summary: string;
  sections: { title: string; text: string }[];
};

export const articles: Article[] = [
  ...extraArticles,
  {
    slug: "chon-xe-limousine",
    title: "Chọn xe limousine, giường nằm hay ghế ngồi?",
    summary:
      "So sánh không gian, tiện nghi và những điều cần kiểm tra trước khi chọn chuyến.",
    sections: [
      {
        title: "Bắt đầu từ nhu cầu di chuyển",
        text: "Với chuyến đi ngắn, ghế ngồi có thể phù hợp khi bạn ưu tiên chi phí và giờ xuất phát. Chuyến dài hoặc đi đêm thường cần không gian nghỉ ngơi. Limousine là tên gọi cho nhiều cấu hình khác nhau; hãy kiểm tra loại xe và sơ đồ ghế của chính chuyến bạn chọn.",
      },
      {
        title: "Đọc thông tin của chuyến xe",
        text: "So sánh giờ khởi hành, điểm đón, điểm trả và giá từng loại ghế. Không nên suy ra tiện nghi chỉ từ hình ảnh minh họa. Nếu thông tin chưa được nhà xe cập nhật, hãy xác nhận trước khi thanh toán, đặc biệt với hành lý cồng kềnh hoặc nhu cầu hỗ trợ di chuyển.",
      },
      {
        title: "Chọn ghế và giữ chỗ",
        text: "Ghế đang chọn trên sơ đồ chưa phải là ghế được giữ riêng. Chỗ chỉ được giữ sau khi hệ thống xác nhận yêu cầu giữ ghế thành công. Nếu một người khác giữ ghế trước, hệ thống sẽ yêu cầu bạn chọn lại. Thời hạn giữ chỗ được hiển thị ở bước thanh toán.",
      },
    ],
  },
  {
    slug: "huong-dan-dat-ve",
    title: "Hướng dẫn đặt vé và kiểm tra trạng thái",
    summary:
      "Từ tìm chuyến đến nhận xác nhận của nhà xe, từng bước đều có thể kiểm tra lại.",
    sections: [
      {
        title: "Tìm chuyến phù hợp",
        text: "Chọn nơi đi, nơi đến và ngày đi trên trang tìm vé. Các chuyến hiển thị được lấy từ lịch trình đang hoạt động. Dùng bộ lọc nhà xe, giờ đi và mức giá để thu hẹp kết quả. Khi không có chuyến, hãy thử ngày khác hoặc liên hệ nhà xe; hệ thống không tự tạo chuyến thay thế.",
      },
      {
        title: "Nhập thông tin và thanh toán",
        text: "Chọn tối đa bốn ghế, điền họ tên, số điện thoại và email, rồi kiểm tra điểm đón/trả. Sau khi giữ ghế thành công, thanh toán theo thông tin được cung cấp. Nút “Tôi đã thanh toán” gửi yêu cầu kiểm tra đến nhà xe, chưa xác nhận rằng tiền đã được nhận.",
      },
      {
        title: "Lưu mã vé",
        text: "Lưu mã vé và số điện thoại đã dùng khi đặt. Bạn có thể nhập cả hai tại trang kiểm tra vé để xem trạng thái. Chỉ sử dụng vé khi nhà xe đã xác nhận. Khi cần đổi chuyến hoặc xử lý tiền đã chuyển, liên hệ trực tiếp nhà xe theo thông tin trong danh bạ.",
      },
    ],
  },
  {
    slug: "kinh-nghiem-den-ben-xe",
    title: "Chuẩn bị trước khi đến bến xe",
    summary:
      "Kiểm tra điểm đón, hành lý và thông tin liên hệ để chủ động hơn trước giờ đi.",
    sections: [
      {
        title: "Xác nhận đúng điểm đón",
        text: "Một nhà xe có thể đón ở nhiều nơi. Địa chỉ văn phòng, bến xe và điểm đón trên vé có thể khác nhau. Xem lại điểm đón đã chọn trong thông tin đặt vé và xác nhận với nhà xe nếu chưa rõ. Dự trù thêm thời gian di chuyển khi đi vào giờ cao điểm.",
      },
      {
        title: "Chuẩn bị thông tin cần thiết",
        text: "Lưu mã vé, số điện thoại đặt vé và thông tin liên hệ của nhà xe. Chuẩn bị giấy tờ mà nhà xe yêu cầu và kiểm tra quy định hành lý trước chuyến đi. Đồ có giá trị, thuốc cần dùng và giấy tờ cá nhân nên để trong hành lý xách tay.",
      },
      {
        title: "Khi lịch trình thay đổi",
        text: "Theo dõi thông báo từ nhà xe qua thông tin liên hệ đã đăng ký. Nếu cần thay đổi kế hoạch, kiểm tra trạng thái vé trước khi đặt lại. Không chuyển tiền thêm theo hướng dẫn từ người lạ chỉ vì họ biết mã vé của bạn.",
      },
    ],
  },
];

export const policies: Article[] = [
  {
    slug: "bao-mat",
    title: "Thông tin về quyền riêng tư",
    summary:
      "Dữ liệu nào được sử dụng trong quá trình đặt vé và cách bảo vệ thông tin của bạn.",
    sections: [
      {
        title: "Thông tin phục vụ chuyến đi",
        text: "Thông tin hành khách gồm họ tên, số điện thoại, email và điểm đón/trả được sử dụng để xử lý đặt vé và liên hệ về chuyến đi. Tài khoản lưu thông tin hồ sơ mà bạn cung cấp. Không nhập số thẻ ngân hàng, mật khẩu ngân hàng hoặc mã OTP ngân hàng vào phần ghi chú và khung chat.",
      },
      {
        title: "Truy cập và bảo vệ vé",
        text: "Tra cứu vé yêu cầu mã vé cùng số điện thoại đặt vé. Liên kết và phiên truy cập thanh toán có thể cho phép thao tác với vé; không chia sẻ chúng công khai. Đăng xuất sau khi dùng thiết bị chung. Liên hệ đơn vị vận hành nếu cần kiểm tra hoặc chỉnh sửa dữ liệu cá nhân.",
      },
    ],
  },
  {
    slug: "dieu-khoan",
    title: "Hướng dẫn giao dịch và điều kiện sử dụng",
    summary:
      "Hiểu rõ thông tin chuyến xe và các bước xác nhận trước khi giao dịch.",
    sections: [
      {
        title: "Thông tin trước khi đặt",
        text: "Kiểm tra lịch khởi hành, loại ghế, điểm đón/trả, thông tin nhà xe và tổng tiền trước khi giữ chỗ. Giá và số ghế có thể thay đổi trước khi hệ thống hoàn tất giữ chỗ. Hệ thống sẽ thông báo khi yêu cầu không thể thực hiện theo thông tin cũ.",
      },
      {
        title: "Trách nhiệm của hành khách",
        text: "Cung cấp thông tin liên hệ chính xác và tuân thủ quy định vận chuyển của nhà xe. Không sử dụng hệ thống để giữ ghế hàng loạt, cung cấp thông tin sai hoặc truy cập vé của người khác. Các yêu cầu hỗ trợ đặc biệt cần được xác nhận trực tiếp với nhà xe.",
      },
    ],
  },
  {
    slug: "doi-tra-hoan-tien",
    title: "Đổi vé, hủy vé và yêu cầu hoàn tiền",
    summary:
      "Phân biệt hủy yêu cầu giữ chỗ với việc hoàn tiền cho vé đã thanh toán.",
    sections: [
      {
        title: "Hủy chỗ chưa thanh toán",
        text: "Yêu cầu đang giữ ghế có thể được hủy trong trang thanh toán hoặc tra cứu vé. Khi hết thời hạn giữ chỗ, yêu cầu tự hết hạn và ghế được mở lại. Nếu đã chuyển tiền, hãy liên hệ nhà xe ngay cả khi trạng thái hệ thống chưa được xác nhận.",
      },
      {
        title: "Vé đã được xác nhận",
        text: "Vé đã thanh toán cần được nhà xe kiểm tra trước khi đổi, hủy hoặc hoàn tiền. Mức phí, khả năng đổi và thời gian xử lý phụ thuộc điều kiện của nhà xe và thời điểm yêu cầu. Trang này không cam kết một tỷ lệ hoàn tiền chung cho mọi chuyến. Hãy lưu chứng từ thanh toán để đối chiếu.",
      },
    ],
  },
  {
    slug: "thanh-toan",
    title: "Thanh toán và xác nhận giao dịch",
    summary:
      "Cách nhận biết ghế đã giữ, yêu cầu chờ kiểm tra và vé đã xác nhận.",
    sections: [
      {
        title: "Thanh toán trong thời hạn giữ chỗ",
        text: "Chọn phương thức đang hoạt động và làm theo thông tin tại trang thanh toán. Kiểm tra người nhận, số tiền và nội dung chuyển khoản trước khi xác nhận ở ứng dụng ngân hàng. Không chuyển tiền nếu thông tin người nhận còn thiếu hoặc có dấu hiệu bất thường.",
      },
      {
        title: "Yêu cầu kiểm tra thanh toán",
        text: "Bấm “Tôi đã thanh toán” sau khi thực hiện giao dịch để nhà xe kiểm tra. Vé ở trạng thái chờ xác nhận cho đến khi người quản trị đối chiếu và duyệt. Hệ thống hiện hỗ trợ quy trình kiểm tra thủ công; không tự suy ra giao dịch thành công từ thao tác bấm nút.",
      },
    ],
  },
  {
    slug: "quy-che",
    title: "Quy trình hoạt động của hệ thống",
    summary:
      "Các bên tham gia, trạng thái đặt chỗ và kênh xử lý khi có vấn đề.",
    sections: [
      {
        title: "Tra cứu và đặt chỗ",
        text: "Hệ thống cung cấp danh bạ nhà xe, bến xe, tuyến đường và lịch chạy do đơn vị vận hành quản lý. Hành khách tìm chuyến, chọn ghế và gửi yêu cầu thanh toán. Nhà xe hoặc quản trị viên kiểm tra giao dịch trước khi xác nhận vé.",
      },
      {
        title: "Phản hồi và hỗ trợ",
        text: "Sử dụng trang liên hệ để gửi nội dung cần hỗ trợ. Với vấn đề sát giờ khởi hành, hãy liên hệ nhà xe trực tiếp. Giữ lại mã vé và chứng từ liên quan, nhưng không gửi mật khẩu hoặc thông tin bí mật trong phản hồi.",
      },
    ],
  },
];
