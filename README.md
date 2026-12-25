# Cờ Tự Động: Thám Hiểm

RPG thám hiểm kết hợp auto-chess và idle, chạy trên web và Android. Dùng Vite, TypeScript, Phaser 3, React, Tailwind CSS và Capacitor.

## Chạy trên web

```bash
npm install
npm run dev
```

Mở http://localhost:5173. Kiểm tra trước khi commit: `npm run typecheck`, `npm test`, `npm run build`.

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
