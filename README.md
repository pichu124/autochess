# Cờ Tự Động: Thám Hiểm

RPG thám hiểm kết hợp auto-chess và idle, chạy trên web và Android. Dùng Vite, TypeScript, Phaser 3, React, Tailwind CSS và Capacitor.

## Chạy trên web

```bash
npm install
npm run dev
```

Mở http://localhost:5173. Kiểm tra trước khi commit: `npm run typecheck`, `npm test`, `npm run build`.

## Đưa lên GitHub Pages

Bật một lần: Settings > Pages > Build and deployment > Source: **GitHub Actions**. Sau đó mỗi lần `main` thay đổi, `.github/workflows/pages.yml` chạy test, build rồi đăng lên https://pichu124.github.io/autochess/.

## Trong game có gì

- **Mỗi lượt một khác:** vị trí trại, rương và sự kiện đổi theo từng lượt. Thắng màn 2 sẽ mở bậc khó 1 đến 10, quái mạnh hơn và thưởng nhiều hơn.
- **Thẻ thăng cấp:** ngoài thẻ cộng chỉ số còn có thẻ đổi cách đánh, ví dụ xác quái nổ dây chuyền.
- **Trùm:** còn nửa máu thì nổi giận, gọi quái, lao thẳng hoặc bắn đạn vòng tròn.
- **Doanh trại (nút Chỉ Huy):** trang bị, thiên phú, chọn màn và bậc, 3 nhiệm vụ mỗi ngày, sổ tay tướng và trang bị, nút tắt âm thanh và rung.

Muốn chỉnh cân bằng, sửa các file trong `src/data/`: `stages.json` (màn, trùm, bậc khó, thẻ), `events.json` (sự kiện), `goals.json` (nhiệm vụ, hướng dẫn), `feel.json` (âm thanh, rung), `vfx.json` (cỡ hình, màu và kiểu hiệu ứng kỹ năng, cảnh trùm ra mắt), `rigs.json` (tư thế và nhịp cử động của nhân vật), `scenery.json` (nền đất, cây cối, sương và đom đóm của từng màn).

Bản dự phòng của nhân vật, hiệu ứng và biểu tượng kỹ năng là các file SVG trong `src/game/art/`, tên file trùng với mã hình trong game. Muốn đổi hình, ghi đè file đó (nhân vật vẽ quay mặt sang phải). Nếu một hình bị lỗi, game tự vẽ hình đơn giản thay thế.

Nhân vật, quái, trùm, cảnh vật của cả hai màn, biểu tượng kỹ năng và hiệu ứng chiêu dùng hình dựng 3D bằng Blender, để trong `src/game/art/baked/`. Hình ở đây được ưu tiên hơn file SVG cùng tên; file SVG là bản dự phòng khi hình không tải được. Muốn sửa, chỉnh mô hình trong `art/blender/` (`heroes.py`, `squad.py`, `monsters.py`, `warden.py`, `scenery.py`, `effects.py`) rồi dựng lại, không cần cài phần mềm Blender (cần Python 3.13):

```bash
pip install -r art/blender/requirements.txt
```

```bash
python art/blender/build.py unit_iron_vanguard
```

Lệnh thứ hai không kèm tên thì dựng lại tất cả. Thêm `--preview thu_muc` để xem thử mà không ghi vào game.

Mỗi nhân vật gồm nhiều bộ phận: `<g data-bone="armF" data-pivot="x,y">`, với `data-pivot` là khớp xoay. Phần chỉ hiện từ 2★ hoặc 3★ nằm trong `<g data-star="2">` hoặc `<g data-star="3">`. Tên bộ phận dùng được: `cloak`, `tail`, `wingB`, `wingF`, `legB`, `legF`, `body`, `head`, `jaw`, `armB`, `armF`, `orb`.

Game tự chọn độ nét theo màn hình và tự hạ xuống nếu máy yếu. Người chơi tắt được bằng "Nét cao" trong Doanh Trại.

## Build APK Android

Cần JDK 21 và Android SDK 36. Đặt `ANDROID_HOME` trỏ tới thư mục SDK, hoặc mở thư mục `android/` bằng Android Studio một lần.

```bash
npm run android:apk
```

File tạo ra: `android/app/build/outputs/apk/debug/app-debug.apk`. Cài lên máy đã bật gỡ lỗi USB:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

Sau mỗi lần sửa mã web mà build bằng Android Studio, chạy `npm run android:sync` trước.

Yêu cầu máy: Android 7.0 trở lên, Android System WebView 111 trở lên (cập nhật qua Google Play).

APK debug chỉ để chơi thử. Để đưa lên Google Play cần tạo khóa ký riêng và build bản release bằng Android Studio (Build > Generate Signed App Bundle). Không commit khóa ký vào repo.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/core/` | Logic thuần TypeScript, không phụ thuộc Phaser, có unit test |
| `src/data/` | Chỉ số cân bằng (JSON) và chuỗi tiếng Việt (`i18n.ts`) |
| `src/game/` | Scene, thực thể và hệ thống Phaser |
| `src/ui/` | HUD, cửa hàng, doanh trại (React) và Zustand store |
| `android/` | Dự án Android của Capacitor |
