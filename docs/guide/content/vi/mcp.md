# MCP cho trợ lý AI

api-sim có máy chủ MCP, nhờ đó trợ lý AI (ví dụ trợ lý viết mã) dùng được giả lập thay bạn: đặt địa chỉ webhook, cho khách chuyển khoản hay nhắn tin, rồi đọc nhật ký. Nó làm được những việc như [API điều khiển](./control-api.md).

| Nơi chạy          | Địa chỉ MCP                          |
| ----------------- | ------------------------------------ |
| Trên máy của bạn  | `http://127.0.0.1:4901/mcp`          |
| Máy chủ công khai | `https://api.api-sim.starci.org/mcp` |

Máy chủ dùng streamable HTTP, không giữ phiên và trả lời bằng JSON. Mọi lời gọi cần `Authorization: Bearer <khoá của bạn>`.

Toàn bộ dữ liệu là bịa ra. Mỗi khoá chỉ mở được cửa hàng do chính nó tạo, nên trợ lý AI của bạn không đụng tới cửa hàng khác. Đừng nhập khoá API thật, mật khẩu hay dữ liệu khách hàng, và nhắc trợ lý AI của bạn như vậy.

## Tạo khoá

Đăng nhập web, mở mục **Kết nối AI** trên menu (`/connect`), đặt tên rồi tạo khoá. Chép ngay: khoá bắt đầu bằng `apisim_` và chỉ hiện một lần. Mỗi tài khoản có tối đa 10 khoá đang dùng. Thu hồi khoá ngay trên trang đó, khoá ngừng chạy lập tức. Khoá cũng ngừng chạy khi tài khoản bị khoá hoặc bị xoá.

Từ script thì dùng `GET /mcp-keys`, `POST /mcp-keys` với `{"name": "..."}` và `DELETE /mcp-keys/<id>`, kèm [access token](./control-api.md#đăng-nhập-từ-script).

Đừng đưa khoá vào kho mã. Ví dụ Codex và Cursor dưới đây đọc khoá từ biến môi trường `APISIM_KEY` (tên gì cũng được).

## Claude Code

```sh
claude mcp add --scope user --transport http api-sim https://api.api-sim.starci.org/mcp --header "Authorization: Bearer apisim_…"
```

Thay `apisim_…` bằng khoá của bạn. Lệnh viết trên một dòng nên chạy được trong PowerShell, cmd, bash và zsh. `--scope user` thêm máy chủ cho mọi dự án của bạn. Claude Code lưu khoá trong cấu hình của nó.

## Codex

Trong `~/.codex/config.toml`:

```toml
[mcp_servers.api-sim]
url = "https://api.api-sim.starci.org/mcp"
bearer_token_env_var = "APISIM_KEY"
```

## Cursor

Trong `~/.cursor/mcp.json` (mọi dự án) hoặc `.cursor/mcp.json` (một dự án):

```json
{
  "mcpServers": {
    "api-sim": {
      "url": "https://api.api-sim.starci.org/mcp",
      "headers": { "Authorization": "Bearer ${env:APISIM_KEY}" }
    }
  }
}
```

Cursor thay `${env:APISIM_KEY}` bằng giá trị của biến môi trường.

## Trợ lý khác

Trợ lý nào kết nối được máy chủ MCP từ xa qua streamable HTTP và cho đặt header thì chỉ cần:

- Địa chỉ: `https://api.api-sim.starci.org/mcp` (hoặc `http://127.0.0.1:4901/mcp`)
- Header: `Authorization: Bearer <khoá của bạn>`

## Công cụ

Thứ tự thường dùng: `list_vendors`, `set_webhook`, `run_action`, `read_log`.

| Công cụ           | Làm gì                                                                 |
| ----------------- | ---------------------------------------------------------------------- |
| `list_vendors`    | Các hãng kèm địa chỉ, chế độ, tốc độ gửi lại và địa chỉ webhook        |
| `get_vendor`      | Một hãng: cài đặt và khoá thử, dữ liệu, các lần gửi webhook            |
| `get_origins`     | Địa chỉ giả lập nào thay cho máy chủ thật nào                          |
| `set_webhook`     | Địa chỉ webhook và giá trị cài đặt của một hãng                        |
| `list_actions`    | Các hành động, mỗi cái kèm JSON Schema của đầu vào và một ví dụ        |
| `run_action`      | Làm việc người dùng làm ở hãng                                         |
| `set_mode`        | Gửi trùng, chậm, lỗi hoặc hết hạn token; `normal` để trở lại           |
| `set_retry_speed` | Gửi lại theo lịch thật hay lịch nhanh                                  |
| `read_log`        | Nhật ký, lọc theo hãng, từ một số thứ tự, theo chữ trong đích (`q`) hoặc chỉ dòng lỗi (`failed`)                             |
| `list_scenarios` | Các tình huống có sẵn ở từng hãng, kèm từng bước |
| `play_scenario` | Chạy một tình huống, ví dụ khách hỏi size rồi đặt hàng trên Zalo |
| `read_scenario_run` | Tình huống đang chạy tới bước nào, app có nhận và trả lời không |
| `stop_scenario_run` | Dừng tình huống đang chạy |
| `replay_webhook`  | Gửi lại một lần gửi                                                    |
| `read_clock`      | Giờ giả lập                                                            |
| `move_clock`      | Tua đồng hồ tới, hoặc về giờ thật                                      |
| `list_profiles`   | Những người bịa ra                                                     |
| `create_profile`  | Thêm một người bịa ra                                                  |
| `list_shops`      | Các [cửa hàng](./shops.md) giả |
| `create_shop`, `update_shop` | Thêm cửa hàng, sửa những gì nó hiện ở một hãng hoặc tài khoản ngân hàng |
| `delete_shop`     | Xoá cửa hàng cùng khoá và dữ liệu |
| `load_world`      | Nạp [tệp dữ liệu](./shops.md#tệp-dữ-liệu), hoặc chỉ đọc thử |
| `load_sample_world` | Về dữ liệu mẫu có sẵn |
| `reset_data`      | Bỏ dữ liệu của một hãng, một cửa hàng hoặc tất cả, về tệp đã nạp hoặc dữ liệu mẫu. Ảnh hưởng tới mọi người dùng chung bản cài |

### Khóa được làm gì

Khóa truy cập chỉ được đụng tới cửa hàng do chính nó tạo, ở đây cũng như ở [API điều khiển](./control-api.md):

- `create_shop` tạo một cửa hàng của khóa, cùng lúc tối đa 3. `list_shops` chỉ liệt kê các cửa hàng đó, `update_shop` và `delete_shop` cũng chỉ sửa và xóa được chúng.
- Các công cụ nói về một cửa hàng, `read_log`, `replay_webhook` và các kịch bản chỉ làm trên cửa hàng của khóa; lời gọi không ghi cửa hàng được hiểu là cửa hàng đầu tiên của khóa, không phải cửa hàng đầu tiên của bản cài.
- Mọi cửa hàng khác, các lần gửi webhook và lượt chạy kịch bản của chúng đều trả lời "không tìm thấy".
- Những gì dùng chung cho mọi người thì khóa bị từ chối: `read_clock`, `move_clock`, `list_profiles`, `create_profile`, `reset_data`, `load_world`, `load_sample_world`.

Lời gọi MCP nào cũng đi bằng khóa, nên hãy tạo cửa hàng trước tiên.

Công cụ nói về một hãng nhận thêm `shop`, ở SePay thêm `account`; không ghi thì hiểu là cửa hàng đầu tiên. Muốn lưu tệp dữ liệu thì dùng `GET /_sim/world`, vì câu trả lời ở đây bị cắt ngắn.

## Giới hạn

- Văn bản dài trong câu trả lời (thân yêu cầu trong nhật ký, nội dung tệp) bị cắt ở 2000 ký tự và có ghi rõ.
- `read_log` trả 20 dòng nếu không yêu cầu thêm, tối đa 100.
- Thân một yêu cầu tối đa 1,5 MB.
- Tối đa 600 yêu cầu mỗi phút từ một địa chỉ, mỗi yêu cầu một lệnh gọi: gửi một mảng lệnh gọi thì nhận 400.
- Chỉ `POST` chạy; `GET` và `DELETE` trả 405. Trang web của site khác bị từ chối.
