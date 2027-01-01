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

- **Lần chơi đầu:** người mới vào một bản đồ ngắn riêng: đi vài bước là đánh, mua ba quân là có tướng 3★, rồi gặp trùm. Hướng dẫn hiện từng câu theo việc đang làm. Số liệu ở `src/data/firstRun.json`.
- **Mười giây đầu:** trang có màn chờ ngay khi mở, máy game tải song song. Người mới thấy bàn tay chỉ cách kéo; đứng yên 7 giây thì Chỉ huy tự đi tới trận đầu (`nudge` trong `src/data/firstRun.json`). Số đếm ẩn danh bỏ qua máy thử tự động và localhost.
- **Một nút Chơi:** ở làng và Doanh Trại có một nút lớn tự chọn việc đáng chơi nhất lúc đó (lượt đang dở, giải đấu dở, màn tiếp theo, kẻ thù đang chờ, việc trong ngày, bậc cao nhất) trong `src/core/playNow.ts`. Các chế độ khác thu thành từng dòng, chạm mới mở.
- **Chuyến đi bốn vùng đất (thử nghiệm kiểu nhập vai):** Thung Lũng Sương và ba vùng lớn sau nó nối hết tám màn thành một chuyến đi: làng, năm nhiệm vụ mỗi vùng, hang phụ, cổng khóa, đường tắt. Giải phóng một vùng thì đưa cả đội sang vùng kế (mang theo nhiều nhất `purse` vàng; đội mạnh hơn đang chờ thì được giữ lại); mỗi vùng có ô lưu riêng, thua được khiêng về làng. Mỗi vùng có một **bạn đồng hành** đi cùng mãi, lên cấp, chọn tài lẻ và kể chuyện của mình (tối đa hai người đi cùng một lúc, không chiếm ô đội hình). Tắt ở Cài đặt → Kiểu chơi. Chỉnh ở `src/data/regions/*.json`, `src/data/companions.json`, `src/data/waves.json`; lời thoại ở `src/data/regionWords.ts` và `companionWords.ts`.
- **Dễ vào game:** trùm hai màn đầu chờ tới khi dọn đủ trại, tối đa hai dòng báo cùng lúc (`src/data/newcomer.json`); bán tướng có vài giây để hoàn tác (`src/core/sale.ts`).
- **Trận nhiều đợt:** trại ở ba màn đầu có 2-3 đợt quái, đợt cuối do thủ lĩnh dẫn; trùm còn nửa máu thì gọi lính canh che chắn, hạ hết lính thì trùm choáng và đau hơn; thắng quá dễ thì trại sau mạnh lên. Số liệu ở `src/data/waves.json`, bậc khó trên 3 vẫn như cũ. Tắt "Trận nhiều đợt" trong Cài đặt là về kiểu đánh nhanh trước đây.
- **Chỉ số**: nút Chỉ số trên cùng, hoặc chạm vào Chỉ huy hay tướng ngoài trận, để xem máu, công, giáp, tốc đánh… kèm phần cộng thêm. Trong Doanh Trại, Sổ Tay có chỉ số gốc của từng tướng, chỗ chọn Chỉ huy có chỉ số của Chỉ huy.
- **Bậc khó tăng dần trong lượt:** trại đầu chỉ mang 35% sức của bậc, tới trại cuối và trùm mới đủ (`firstCampPct` trong `src/data/stages.json`), nên bậc cao thử tài ở trùm chứ không chặn ngay trại đầu.
- **Thế cờ hôm nay:** mỗi ngày một thế cờ chung cho mọi người: có sẵn tướng và đội địch, chỉ xếp chỗ đứng rồi xem hai đội tự đánh, 3 lượt, thắng càng sớm càng nhiều ngọc, khoe kết quả bằng ô xanh đỏ. 49 thế trong `src/data/puzzles.json`, khó dần từ thứ Hai tới Chủ nhật, thế nào cũng có lời giải đã thử.
- **Lửa trại:** giữa mỗi màn cả đội ngồi lại, hai tướng trò chuyện, chọn một việc: hồi máu, luyện một tướng, hoặc kết đôi bạn để cùng ra trận thì mạnh hơn (`src/data/campfire.json`).
- **Vẽ để tung chiêu:** trong trận bấm Vẽ chiêu rồi vẽ vòng tròn, tia sét, chữ V hoặc gạch ngang để tung bốn chiêu của Chỉ Huy; trận chậm lại khi vẽ, nét đẹp được cộng tới 30% sức (`src/data/gestures.json`). Nút chiêu vẫn dùng như cũ.
- **Tính nết:** mỗi tướng mua về có một trong 8 tính (liều, nhát, hay ghen, kiêu, nóng nảy, thích một mình, quấn bạn, ham ăn), hiện ra đúng lúc trong trận; hai tướng giống nhau không còn đánh y hệt (`src/data/tempers.json`). Các trận cần công bằng thì không có.
- **Mỗi lượt một khác:** vị trí trại, rương và sự kiện đổi theo từng lượt. Thắng màn cuối sẽ mở bậc khó 1 đến 10, quái mạnh hơn và thưởng nhiều hơn.
- **Tám màn chơi:** Rừng Sương Mù, Di Tích Cổ, Vực Tinh Thể, Ải Tuyết, Thành Phố Trên Mây, Biển Chìm, Lâu Đài Gương, Núi Lửa Ngủ Quên. Màn 3 có mặt băng trơn trượt và vũng dung nham đốt bất cứ ai đứng trong. Màn 4 là thủ thành: quái kéo tới từng đợt, cổng vỡ là thua, giữa hai đợt có thời gian nhặt rương và sửa cổng. Màn 5 là các hòn đảo nối bằng cầu: mỗi ngã rẽ chỉ được chọn một bên, đường hiểm thưởng nhiều hơn, và gió lớn thổi lệch đạn bắn xa. Màn 6 có thủy triều: nước cạn thì mở đường tắt và rương dưới đáy biển, nước dâng thì cuốn vào bờ và thu hẹp vòng đánh. Màn 7 có gương: vào trận, bản sao của chính đội bạn bước ra đánh lại, còn Nữ Hoàng Gương dùng lại từng chiêu của Chỉ huy bạn đang chơi. Màn 8 có dung nham dâng từ dưới lên (`stages.json` → `lava`): trại và rương bỏ lại phía sau bị nuốt mất, vòng đánh hẹp dần, và trùm đánh thức cả ngọn núi khi còn 60% máu.
- **Cốt truyện:** mỗi màn có vài khung tranh mở đầu và kết thúc, lời thoại đổi theo Chỉ huy. Bỏ qua được, và xem lại được trong Sổ Tay.
- **Năm Chỉ huy:** mỗi người có bộ chiêu và lợi thế riêng, chọn ở Doanh Trại. Thuật Sĩ Bóng Tối gọi quái vừa hạ dậy đánh cho mình, đổi bằng máu bản thân. Nhạc Sư đánh theo nhịp nhạc: bấm chiêu đúng nhịp thì chiêu mạnh hơn và cả đội đánh đau, đánh nhanh hơn; lệch nhịp thì chiêu vẫn như thường.
- **Thử thách hằng ngày:** mỗi ngày một bản đồ và một luật lạ, ai chơi cũng gặp y như nhau, tính điểm để tự phá kỷ lục.
- **Thi với bạn bè:** tạo mã hoặc liên kết gửi cho bạn bè để chơi cùng bản đồ, cùng luật rồi so điểm. Không cần tài khoản, mã chứa sẵn mọi thứ.
- **Đấu với đội của bạn bè:** gửi mã đội hình của mình, hoặc dán mã của bạn để đánh với đội đó.
- **Hành trình tuần:** ba chặng liền nhau giữ nguyên đội hình, đổi bản đồ và luật mỗi tuần.
- **Trùm ẩn:** mỗi màn giấu một trùm, chỉ hiện khi làm đúng điều câu đố trong tab Màn Chơi gợi ý. Hạ được thì nhận trang bị riêng.
- **Sự kiện có chuyện kể:** nhiều sự kiện trên bản đồ có lựa chọn, có trận đánh và phần tiếp theo ở chỗ khác.
- **Thân thiết với tướng:** cùng thắng trận thì mở tiểu sử, áo mới, áo vàng và cộng chút chỉ số, xem trong Sổ Tay.
- **Sự kiện theo mùa:** Tết, Trung Thu (theo âm lịch Việt Nam) và Giáng Sinh tự bật theo ngày trên máy: cảnh và làng được trang trí, có 3 nhiệm vụ riêng, làm đủ thì được một màu áo giữ mãi.
- **Thống kê:** 20 lượt gần nhất, tướng dùng nhiều nhất, tỷ lệ thắng theo Chỉ huy, xem trong Sổ Tay.
- **Hai loại tiền:** vàng chỉ dùng trong lượt để mua tướng; ngọc giữ mãi, dùng cường hóa trang bị và xây Làng. Thắng lượt thì vàng còn lại đổi thành ngọc.
- **Mốc dẫn đường và nhịp 40 giây:** hang trùm, khói trại, cột sáng đền, ánh rương và vòng sự kiện soi qua sương mù; thứ ngoài tầm mắt hiện thành ánh sáng ở mép màn hình, hang trùm càng gần càng lớn. Mỗi lượt so 12 bản đồ rồi chọn bản đồ có nhịp tốt nhất, để khoảng 40 giây luôn gặp một điều khác loại. Số liệu ở `src/data/landmarks.json` và `rhythm` trong `src/data/events.json`.
- **Phần thưởng bất ngờ:** rương có thể biến thành loại tốt hơn ngay lúc mở; Rương Chạy Trốn thỉnh thoảng nhảy ra sau một trại và rơi vàng khi bị đuổi; mỗi bộ phận trùm bị bẻ có thể cho thêm một món hợp với bộ phận đó. Tỉ lệ ghi công khai ở Sổ Tay. Số liệu ở `src/data/surprises.json`.
- **Chỗ tiêu ngọc:** thương nhân mỗi tuần (3 món, có Mảnh Cổ Vật), rèn dòng phụ cho đồ Hiếm trở lên (giá tăng sau mỗi lần, hạ lại vào thứ Hai), đồ trang trí Làng, áo mới và bữa tiệc trước lượt. Số liệu ở `src/data/market.json`; bài kiểm tra mô phỏng 8 tuần thu chi.
- **Mặt đất phản ứng (màn 1, 2, 3, 7, 8):** cỏ khô bắt lửa và cháy lan theo gió, mưa dập lửa, lửa làm nổ thùng thuốc và thùng nổ đốt cỏ; băng dập lửa thành vũng nước, đóng băng mặt nước cho trơn; sét giật cả vũng. Một bảng luật cho cả Chỉ huy, tướng và quái ở `src/core/ground.ts`, số liệu ở `src/data/ground.json`.
- **Bốn tướng 5 vàng, mỗi tướng đổi một luật:** Thời Nữ dừng thời gian và rút ngắn hồi chiêu của Thủ Lĩnh; Thần Tài trả lãi vàng sau mỗi trại và đánh đau theo số vàng đang giữ; Long Vương làm mọi tộc, hệ trong đội được tính thêm một quân; Bóng Trộm Chiêu tung lại tuyệt chiêu đồng đội vừa dùng. Có trong cửa hàng từ cấp 5, tỷ lệ 1–6%. Luật ở `src/core/ruleBreakers.ts`, số liệu ở `src/data/units.json`, mô hình ở `art/blender/gods.py`.
- **Thức Tỉnh:** tướng 3★ nhận bản sao dư; đủ số thì mọc cánh, mạnh hơn và tung tuyệt chiêu hai lần. Mỗi loại một con một lượt, không tính khi đấu với đội người khác. Số liệu ở `awakening` trong `src/data/units.json`.
- **Giao diện trong thế giới:** đèn lồng của Chỉ huy sáng theo máu, viên sáng quanh Chỉ huy cho biết chiêu nào sẵn sàng, thương nhân kéo xe theo đội (chạm vào để mở Cửa Hàng), Làng là lối vào các trang của Doanh Trại. Bật "Hiện số" trong Cài đặt để thấy lại thanh HP. Số liệu ở `src/data/diegetic.json`.
- **Rơi đồ có bậc và bảo hiểm:** sáu bậc, đồ càng hiếm cột sáng càng cao, từ Sử Thi trở lên soi xuyên sương mù. Cổ Vật chỉ rơi từ màn 5, mỗi món có một hiệu ứng riêng; Chỉ Huy đeo thì cả đội nhận một phần. Càng lâu không ra Huyền Thoại hoặc Cổ Vật thì tỉ lệ càng tăng, tới mốc thì chắc chắn có. Tỉ lệ và bộ đếm hiện ở Sổ Tay. Số liệu ở `src/data/loot.json` và `src/data/items.json`.
- **Thành tựu:** nhận ngọc và mở màu áo cho Chỉ huy.
- **Chơi tiếp:** tắt game giữa chừng, mở lại vẫn chơi tiếp được. Thua nhiều lần liền ở một màn thì được tiếp sức.
- **Khoe kết quả:** cuối lượt có nút tạo ảnh đội hình để gửi bạn bè.
- **Cài như ứng dụng:** trang web cài được lên màn hình chính và chơi được khi mất mạng.
- **28 tướng từ 1 đến 5 vàng, 27 loại quái và trùm.** Hệ Lửa đốt cháy kẻ địch và lan lửa sang con đứng cạnh. Tướng 3★ có tuyệt chiêu riêng và được chọn một trong hai hướng tiến hóa. Mỗi hướng có màu hào quang và màu chiêu riêng. Trong bảng Đội Hình có nút tự xếp.
- **Quái học cách bạn đánh (từ màn 3):** thắng một trại xong, hai trại gần nhất đổi quân để khắc chế: đội dựa vào một tướng gặp Cai Ngục Xích, đội toàn bắn xa gặp Linh Miêu Đêm, đội sống nhờ hồi máu gặp Thầy Lang Dịch, đội dồn sát gặp nấm nổ. Trại có dấu `!`, chạm vào để xem. Thắng gần như không mất máu thì quái phía trước mạnh dần, vàng rơi cũng nhiều hơn; đánh vất vả thì hạ lại. Chỉ áp dụng ở các màn chính. Chỉnh ở `src/data/answers.json`.
- **Quen đòn và trùm mất kiên nhẫn:** tướng 3★ gánh nhiều sát thương thì nổi danh, quái dần chống được đòn và đánh tướng đó đau hơn; cho nghỉ thì chúng quên (`wary` trong `src/data/answers.json`, trần tăng theo bậc). Bản sao đắt nhanh hơn sau 3★, và mỗi tướng đã Thức Tỉnh làm tướng sau cần thêm bản sao (`src/data/units.json`). Từ bậc 5, đánh trùm quá 36 giây thì trùm đánh đau dần (`bossRage` trong `src/data/stages.json`).
- **Vàng có tính toán:** sau mỗi trại thắng, vàng để dành sinh lãi; thắng liền không mất tướng được thưởng tăng dần, trận mất tướng có vàng an ủi. Sau trại 2 và 5 được chọn một trong bốn tướng miễn phí kèm mảnh trang bị. Mỗi trại đổi được một tướng lấy tướng khác cùng giá, cùng sao. Mở sau 5 trận thắng. Chỉnh ở `src/data/economy.json`. Làm mới cửa hàng liên tục thì mỗi 3 lần giá tăng 1 vàng, thắng trại hoặc qua tầng tháp thì trở lại như đầu (`rerollRise` trong `units.json`). Đã có 3 bản sao của một tướng thì bản tiếp theo đắt thêm 1 vàng, cứ thế tăng (`priceRise`).
- **Đường có ngã rẽ:** trước mỗi màn (sau khi qua màn 1 và thắng 5 trận) có bản đồ ba bậc, mỗi bậc chọn một chỗ: trại khó nhiều thưởng, tiệm rong, chuyện lạ hoặc suối nghỉ. Có nút đi thẳng để bỏ qua. Chỉnh ở `src/data/route.json`.
- **Hai người đánh một trùm:** mỗi người một Chỉ Huy và 4 tướng, máu trùm tính chung. Trùm đổi người để nhắm sau mỗi 9 giây: người bị nhắm chịu đòn nặng hơn, người kia rảnh tay đánh. Chỉ Huy gục thì đồng đội đứng cạnh 2,5 giây để cứu (tối đa 2 lần mỗi trận). Rớt mạng thì tự nối lại. Ba trận thắng đầu mỗi ngày thưởng 80, 40, 20 ngọc; có nút đánh tiếp trong cùng phòng. Đi qua kênh trực tiếp của Supabase, không lưu gì; tắt bằng `coop` trong `src/data/cloud.json`, chỉnh số ở `src/data/coop.json`. Thử một mình: mở hai cửa sổ cùng trình duyệt với `?coop=local`.
- **Kẻ thù truyền kiếp:** từ màn 2, con quái ra đòn cuối cùng hạ Chỉ Huy được đặt tên và nhớ tướng đã đánh nó đau nhất. Lượt sau nó chờ ở một trại, thắng nữa thì lên cấp (tối đa 5). Tướng gây vết sẹo đánh nó đau hơn 30%. Trả được thù thì có ngọc và một món đồ từ Sử Thi. Chỉnh ở `src/data/nemesis.json`, luật ở `src/core/nemesis.ts`.
- **Thu phục quái:** thắng trại, đôi khi một con quái ở lại (45%, chắc chắn sau hai trại không có). Đứng cạnh 1,6 giây là nó theo đội đến hết lượt, vào trận nào cũng có mặt và mang chiêu giống lúc còn là quái. Mỗi lúc chỉ một con. Chỉnh ở `src/data/tame.json`, luật ở `src/core/tame.ts`.
- **Giải đấu 8 đội:** bạn và 7 đội máy, mỗi vòng mua tướng rồi đấu một đội. Thua mất máu, đội cuối cùng còn lại vô địch. Nghỉ giữa chừng được, giải được lưu. Mỗi ngày 3 giải đầu có thưởng ngọc. Chỉnh ở `src/data/cup.json`, luật ở `src/core/cup.ts`.
- **Hợp thể tướng:** mỗi lượt một lần, hai tướng 2★ khác nhau nhập làm một: giữ dáng tướng thứ nhất, thêm chiêu và hệ tộc của tướng thứ hai. Làm trong Đội hình. Chỉnh ở `src/data/union.json`, luật ở `src/core/fusion.ts`.
- **Cược trước trận:** chạm một trại để xem quái, đặt vàng vào một trong hai điều (thắng nhanh, không ai gục, Chỉ Huy ít mất máu, không dùng kỹ năng). Chỉnh ở `src/data/wager.json`, luật ở `src/core/wager.ts`.
- **Truyện tranh của lượt chơi:** hết lượt, game vẽ 4 khung: lên đường, trận nguy nhất, bước ngoặt, kết cục; gửi bạn bè hoặc lưu ảnh. Chỉnh ở `src/data/comic.json`, luật ở `src/core/comic.ts`, nét vẽ ở `src/ui/comicPicture.ts`.
- **Xưởng ráp trùm:** Chọn thân (trùm đã hạ), ba trong 11 chiêu, một điểm yếu và mức sức mạnh. Phải tự hạ được thì mới có mã hoặc đường dẫn `#trum=` để thách bạn bè đánh nhanh hơn; trận nào cũng cân bằng chỉ số. (`src/data/forge.json`, `src/core/forge.ts`)
- **Chuyện riêng của tướng:** sáu tướng (có dấu ✎ trong Sổ Tay) kể chuyện của mình qua ba việc nhỏ; kể trọn thì mở chiêu thứ hai và nhận ngọc. Ở trận xếp hạng và thử thách, chiêu này tắt cho công bằng. Chỉnh ở `src/data/tales.json`.
- **Hỏi ý người chơi:** thỉnh thoảng cuối lượt có một câu hỏi bấm một chạm, gửi dạng số đếm ẩn danh như các số khác. Tắt bằng `ask` trong `src/data/cloud.json`; hàm đếm trên máy chủ phải là bản mới trong `server/autochess.sql`. Câu hỏi ở `src/data/ask.json`, xem kết quả bằng `server/counts.sql`.
- **Quái biến dị:** vài trại có quái mang một đặc điểm lạ, khó hơn nhưng thưởng nhiều hơn.
- **Thời tiết và ngày đêm:** mỗi lượt một kiểu trời, đổi sức mạnh của từng loại chiêu. Chạm biểu tượng ở đầu màn hình để xem.
- **Trang bị ghép trong lượt:** hạ trại nhặt mảnh, ghép hai mảnh thành trang bị rồi đeo cho từng quân ở bảng Đội Hình.
- **Di vật:** hạ xong mỗi trại được chọn 1 trong 3 di vật đổi luật chơi tới hết lượt. Đôi khi có di vật nguyền rủa: lợi rất lớn nhưng phải trả giá.
- **Tháp vô tận:** mở sau khi qua màn 1. Leo từng tầng, cứ 5 tầng gặp trùm, các tầng khác được chọn cửa thường hoặc cửa khó có thưởng thêm, thưởng của tầng đã dọn được giữ ngay cả khi thua, lưu kỷ lục.
- **Cửa hàng:** khóa ô nào thì ô đó giữ nguyên khi làm mới, và chọn được vài tướng đang tìm để cửa hàng ra họ nhiều hơn.
- **Giao tranh:** chạm vào trại để xem trước quái và mức nguy hiểm; nút x2 tăng tốc; sau mỗi trận có bảng sát thương, đỡ đòn, hồi máu của từng quân.
- **Ra lệnh cho từng tướng:** trong trận, kéo từ một tướng tới quái để chọn mục tiêu, trận chậm lại lúc đang ngắm. Giữ tay trên tướng thì tướng lui về sau lưng Chỉ huy. Số liệu ở `src/data/orders.json`.
- **Kết hợp nguyên tố:** hai nguyên tố chạm cùng một con quái sẽ phản ứng, ví dụ lửa với băng thành hơi nước làm quái đánh hụt. Có 6 phản ứng, tự tìm ra thì được ghi vào Sổ Tay và thưởng ngọc. Số liệu ở `src/data/reactions.json`.
- **Xưởng tạo màn:** tự xếp trại quái, rương, đền và trùm trên lưới 6×8, chơi thử, thắng một lần thì gửi được mã cho bạn bè. Mọi người chơi với sức mạnh như nhau; màn tự tạo không cho vàng hay trang bị mang về. Các món ghép ở `src/data/workshop.json` (chỉ thêm vào cuối danh sách, vì mã màn đếm theo thứ tự).
- **Phản đòn:** vòng vàng quanh Chỉ huy khép lại là chiêu của trùm sắp giáng; chạm màn hình (hoặc phím cách) lúc vòng hóa trắng thì chiêu bị phá và trùm choáng. Chạm sớm thì phải chờ một nhịp; phản đòn trúng thì nghỉ 9 giây mới đỡ được chiêu tiếp theo. Số liệu ở `src/data/parry.json`.
- **Cú đánh có lực:** đòn chí mạng khựng lại một nhịp, quái bị hất văng và vỡ theo chất liệu đá, băng, gỗ, slime. Số liệu ở `src/data/impact.json`; tắt Rung thì cũng tắt khựng hình.
- **Giọng nhân vật:** 28 tướng và 14 trùm cất tiếng khi được mua, tung chiêu, gục hoặc gầm lên. Giọng do máy tổng hợp từ `src/data/voices.json`, không có tệp âm thanh nào; tắt riêng được trong Cài đặt.
- **Nhân vật cử động bằng khớp:** đứng thở, đi, lấy đà, ra đòn, tung chiêu, trúng đòn, ngã và ăn mừng (`src/core/rigPose.ts`, `src/data/rigs.json`). Hình vẽ bằng AI chạy trên máy (`art/paint/`), đè lên dáng của mẫu Blender nên khớp nối giữ nguyên.
- **Thẻ thăng cấp:** ngoài thẻ cộng chỉ số còn có thẻ đổi cách đánh, ví dụ xác quái nổ dây chuyền.
- **Trùm:** mất máu thì nổi giận, gọi quái, lao thẳng hoặc bắn đạn vòng tròn. Rồng Tinh Thể ở màn 3 đổi chiêu hai lần và phun dung nham.
- **Đường riêng của từng Chỉ huy:** mỗi người có hai nhánh, mở dần theo cấp, đổi cách dùng chiêu và đội.
- **Biến đổi chiêu trong lượt:** thẻ thăng cấp có loại làm chiêu của Chỉ huy đổi hẳn cách hoạt động tới hết lượt.
- **Địa hình chiến thuật:** thùng nổ, bụi rậm để phục kích và tháp cổ bắn giúp phe chiếm được nó.
- **Làng:** trùm ẩn được giải thoát dọn về làng. Dùng ngọc xây bốn căn nhà, mỗi nhà cho một lợi ích lâu dài.
- **Thú đồng hành:** ba con thú dọn về làng, mỗi lượt dẫn theo một con: Cáo tha đồ rơi, Cú chỉ hướng rương, Rùa đỡ một đòn mỗi trận. Vuốt ve hằng ngày và đi cùng nhau để chúng giỏi hơn.
- **Rung và nhắc:** điện thoại rung theo từng kiểu đòn (`buzz` trong `src/data/feel.json`). App Android có thể nhắc một lần khi kho ngọc đầy, mặc định tắt, không nhắc ban đêm (`src/data/reminder.json`); lời nhắc cần bản APK dựng từ lúc có tính năng này.
- **Thiên nhiên góp trận:** ở màn 4, tựa vào đống tuyết hoặc để đòn nặng làm rung thì tuyết lở quét ngang trận; ở màn 5, gió giật đẩy mọi người, ai sát mép đảo sẽ trượt chân; ở màn 6 có dòng nước cuốn và bong bóng khí (bạn chạm thì hồi máu và chiêu, quái chạm thì bị nhốt). Chỉnh ở `src/data/nature.json`.
- **Săn trùm chung:** một nhóm tối đa 5 bạn dùng một mã, mỗi người đánh Săn trùm tuần của mình và phần máu bào được cộng vào thanh máu chung. Tắt hoặc bật bằng `packs` trong `src/data/cloud.json`; sức trùm và thưởng ở `src/data/pack.json`.
- **Khoảnh khắc đẹp nhất:** game tự quay các trận đánh và giữ khoảng 10 giây hay nhất của lượt; cuối lượt bấm *Xem khoảnh khắc đẹp nhất* để xem, gửi hoặc lưu. Video chỉ nằm trong máy, tắt được trong Cài đặt.
- **Đóng vai trùm:** chọn một trùm đã hạ, điều khiển nó bằng cần và ba, bốn nút chiêu, đánh đội hình của người chơi khác (nhóm Bạn bè). Trùm tự khỏe lên hay yếu đi theo đội gặp phải; càng thắng nhiều bằng một trùm, nó càng yếu và thưởng càng ít.
- **Săn trùm tuần:** mỗi tuần một trùm quay lại với chiêu mới và máu rất lớn. Mỗi ngày đánh ba lượt, sát thương cộng dồn cả tuần, nhận quà theo năm mốc.
- **Sổ tay quái và trùm:** gặp con nào thì mở trang con đó, có cách đánh từng chiêu của trùm.
- **Tiếng đánh nhau:** đòn đánh, chiêu lớn, nổ và tiếng trùm gầm dùng tiếng tạo bằng Stable Audio 3 (`src/game/audio/`, Powered by Stability AI). Đòn ngắn được trộn với tiếng tổng hợp trong `sounds.json` cho gọn và nảy. File chưa tải xong thì game tự dùng tiếng tổng hợp. Cách làm lại nằm trong `art/sound/`: `prompts.json` là mô tả từng tiếng, chạy lần lượt `generate.py`, `made.mjs`, `finish.py`.
- **Âm nhạc:** mỗi vùng đất có nhạc đi đường và nhạc trận, mỗi trùm có nhạc riêng, thêm tiếng gió, chim, than nổ và băng nứt.
- **Dễ nhìn, dễ chơi:** trong phần Cài đặt có chữ to, màu dễ phân biệt, giảm chớp sáng và chế độ chơi bằng tay trái.
- **Cho người khác chơi từ đầu:** nút trong Cài đặt bắt đầu game mới tinh, cất tiến trình của bạn trên máy và cho lấy lại sau.
- **Ván nhanh:** bản đồ nhỏ, ba trại rồi gặp trùm, 3 đến 5 phút.
- **Chiêu đôi:** 12 cặp tướng đứng sát nhau sẽ tung chiêu chung; tự tìm ra thì được ghi vào Sổ Tay và thưởng ngọc.
- **Đội hình mẫu:** có 5 mẫu sẵn và lưu được 6 đội của mình; cửa hàng tô nổi tướng cần mua, bảng Đội Hình hiện chỗ đứng và xếp hộ một chạm.
- **Xem lại trận thua:** tua lại 10 giây cuối, chỉ rõ ai gục trước, lúc nào và vì chiêu nào.
- **Chế độ mở dần:** qua màn 1 rồi các chế độ mới lần lượt hiện ra; ai chơi từ trước giữ nguyên mọi thứ.
- **Màn hình gọn:** mọi cách chơi nằm trong ba nhóm Phiêu lưu, Mỗi ngày và Bạn bè (`src/data/modes.json`); trong trận chỉ còn tốc độ, cửa hàng và kỹ năng.
- **Đấu hạng:** đánh đội hình thật của người khác khi họ không có mặt, 10 trận mỗi ngày, tính điểm và chia bậc theo tuần (`src/data/ladder.json`). Tắt bằng `ladder` trong `src/data/cloud.json`.
- **Màn của mọi người:** đưa màn tự làm (đã tự thắng) lên danh sách chung để người khác chơi, thích hoặc báo xấu; tắt bằng `maps` trong `src/data/cloud.json`.
- **Bẻ bộ phận trùm:** mỗi trùm có hai điểm ◎. Kéo tướng vào đó: bẻ cánh, vũ khí thì trùm mất đòn; bẻ giáp thì hở điểm yếu; trùm choáng và rơi thêm vàng (`src/data/bossParts.json`, `src/core/bossParts.ts`).
- **Tiết kiệm pin:** trong Cài đặt; hình 30 khung một giây lúc đi đường, bớt hiệu ứng.
- **Bảng Hôm nay:** gom mọi việc nên làm trong ngày vào một chỗ.
- **Đo độ mượt:** trong Cài đặt có nút đo tốc độ khung hình ngay trên máy của bạn.
- **Doanh trại (nút Chỉ Huy):** trang bị, thiên phú, chọn màn và bậc, 3 nhiệm vụ mỗi ngày, sổ tay tướng và trang bị. Trong Cài đặt có nút tắt âm thanh, nhạc và rung, và nút Sao lưu tạo mã để mang tiến trình sang máy khác.

Muốn chỉnh cân bằng, sửa các file trong `src/data/`: `stages.json` (màn, trùm, bậc khó, thẻ), `events.json` (sự kiện), `goals.json` (nhiệm vụ, hướng dẫn), `units.json` (tướng, phần `mastery` là chiêu 3★), `evolutions.json` (hai hướng tiến hóa), `story.json` (cốt truyện, lời thoại nằm trong `i18n.ts`), `commanders.json`, `challenge.json`, `achievements.json`, `feel.json` (âm thanh, rung), `vfx.json` (cỡ hình, màu và kiểu hiệu ứng kỹ năng, cảnh trùm ra mắt), `rigs.json` (tư thế và nhịp cử động của nhân vật), `gear.json` (trang bị ghép trong lượt), `relics.json` (di vật), `duos.json` (chiêu đôi), `sounds.json` (âm thanh: mỗi tiếng ghép từ vài lớp, ai phát tiếng nào, tiếng vang của từng màn), `seasons.json` (sự kiện theo mùa), `rhythm.json` (nhịp của Nhạc Sư), `mirror.json` (bản sao trong gương, chiêu Nữ Hoàng soi lại), `plans.json` (đội hình mẫu), `bonds.json` (thân thiết, màu áo của tướng), `terrain.json` (băng, dung nham), `tower.json` (tháp vô tận), `music.json` (nhạc nền viết bằng nốt), `ambience.json` (tiếng gió, chim, băng nứt), `village.json` (làng), `hunt.json` (săn trùm tuần), `moments.json` (video khoảnh khắc: điểm mỗi loại, độ dài, cỡ hình), `villain.json` (đóng vai trùm: sức, nút chiêu, thưởng), `paths.json` (đường của Chỉ huy), `tactics.json` (địa hình chiến thuật), `scenery.json` (nền đất, cây cối, sương và đom đóm của từng màn).

Bản dự phòng của nhân vật, hiệu ứng và biểu tượng kỹ năng là các file SVG trong `src/game/art/`, tên file trùng với mã hình trong game. Muốn đổi hình, ghi đè file đó (nhân vật vẽ quay mặt sang phải). Nếu một hình bị lỗi, game tự vẽ hình đơn giản thay thế.

Mọi hình trong game (nhân vật, quái, trùm, cảnh vật, biểu tượng, trang bị, di vật, sự kiện, làng, tranh truyện) được vẽ bằng AI và để trong `src/game/art/baked/`. Hình ở đây được ưu tiên hơn file SVG cùng tên. Mô tả của từng hình nằm trong `art/paint/`: `characters.json`, `scenery.json`, `things.json`, `scenes.json`; bản gốc 512 px nằm trong `art/paint/originals/`. Muốn vẽ lại, sửa mô tả rồi chạy (cần khoảng 21 GB đĩa và 15 GB RAM):

```bash
bash art/paint/setup.sh
```

```bash
~/.cache/autochess-paint/env/bin/python art/paint/paint.py --again gear_blade
```

```bash
~/.cache/autochess-paint/env/bin/python art/paint/cut.py --into src/game/art/baked gear_blade
```

Dáng đứng và khớp của nhân vật vẫn lấy từ mô hình 3D trong `art/blender/`. Một số khung hiệu ứng màu trắng (khói, vệt chém, sóng, mảnh vụn) cũng dựng từ đó vì game tự nhuộm màu.

Mỗi nhân vật gồm nhiều bộ phận: `<g data-bone="armF" data-pivot="x,y">`, với `data-pivot` là khớp xoay. Phần chỉ hiện từ 2★ hoặc 3★ nằm trong `<g data-star="2">` hoặc `<g data-star="3">`. Tên bộ phận dùng được: `cloak`, `tail`, `wingB`, `wingF`, `legB`, `legF`, `body`, `head`, `jaw`, `armB`, `armF`, `orb`.

Game tự chọn độ nét theo màn hình và tự hạ xuống nếu máy yếu. Người chơi tắt được bằng "Nét cao" trong Doanh Trại.

## Cân bằng tự động

Máy tự chơi hàng nghìn trận với đội 5 tướng và 3 di vật ngẫu nhiên, rồi tính xem từng tướng, di vật và cặp đôi góp thêm bao nhiêu vào kết quả:

```bash
npm i --no-save playwright
```

```bash
node tools/balance/lab.mjs --sec 300 --foes 26
```

Chỉ số là điểm trên thang 100 (100 là thắng không mất máu). So các tướng cùng giá với nhau, và chỉ chỉnh khi chênh lệch lớn hơn hẳn sai số ghi bên cạnh. Di vật cho vàng, thêm ô ra trận hoặc tác động lên Chỉ huy không đo được bằng cách này.

## Tải hình

- Lúc mở, game chỉ chờ hình của màn đầu; hình của màn khác tải ngầm phía sau. Chọn màn chưa có hình thì game báo và chờ đúng hình của màn đó.
- Mỗi nhân vật là một tấm hình cắt sẵn các bộ phận (thân, đầu, tay, vũ khí…), game tự cử động các khớp. Hình được vẽ bằng `art/paint/`, khớp nối nằm trong `src/game/art/baked/<nhân vật>.json`.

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

### App tự cập nhật

App Android tự lấy phần game mới từ trang web, không cần cài lại APK. Mỗi lần build, `dist/update.json` ghi số bản (giờ của commit) và mã kiểm của từng tệp. App đọc tệp này khi mở, chỉ tải tệp đã đổi, rồi dùng bản mới ở lần mở sau (hoặc bấm "Dùng bản mới ngay" trong Cài đặt). Bản mới không khởi động được thì app tự quay về bản cũ và bỏ qua bản đó.

- Đưa mã vào `main` là đủ để mọi app đã cài nhận bản mới.
- Vẫn cần APK mới khi đổi phần gốc Android: thêm plugin Capacitor, đổi quyền, biểu tượng hay tên. Khi web cần phần gốc mới, đặt `needs` trong `src/data/update.json` bằng số bản của APK đó; app cũ hơn sẽ báo cần cài APK.
- APK mới phải ký cùng khóa với bản đã cài thì mới cài đè được.

Yêu cầu máy: Android 7.0 trở lên, Android System WebView 111 trở lên (cập nhật qua Google Play).

APK debug chỉ để chơi thử. Để đưa lên Google Play cần tạo khóa ký riêng và build bản release bằng Android Studio (Build > Generate Signed App Bundle). Không commit khóa ký vào repo.

## Lưu trên mạng và bảng xếp hạng

Hai phần này chạy trên một dự án Supabase. Địa chỉ và khóa công khai nằm trong `src/data/cloud.json`; để trống địa chỉ thì cả hai tự ẩn. Muốn dùng dự án khác: chạy `server/autochess.sql` ở đó rồi đổi hai giá trị này.

Người chơi không cần tài khoản: mỗi bản lưu gắn với một mã 16 ký tự do máy tạo ra, máy chủ chỉ giữ dấu vân tay của mã. Điểm do máy người chơi gửi lên, máy chủ chỉ kiểm tra ngày và khoảng điểm hợp lệ, nên không chống được người cố tình gian lận.

Game bản web và app còn góp số đếm chung: bao nhiêu lượt bắt đầu, thắng, thua hay bỏ dở, và ở trại nào. Không kèm tên, mã hay thông tin máy, nên không biết số nào của ai; tắt được ở Cài đặt, mục Riêng tư. Chạy thử trên máy (`npm run dev`) không gửi gì. Xem số: chạy `server/counts.sql` trong SQL Editor của Supabase. Máy chủ chưa có hàm này thì đặt `"counts": false` trong `src/data/cloud.json`.

Có ba bảng: thử thách hôm nay, tầng tháp cao nhất (không bao giờ làm mới) và sát thương săn trùm trong tuần. Mục `boards` trong `src/data/cloud.json` ghi những bảng mà máy chủ đã biết; bảng nào không có trong đó thì không hiện. Bảng `tower` và `hunt` cần bảng dữ liệu `ranks` và hai hàm `autochess_rank_put`, `autochess_ranks` ở cuối `server/autochess.sql`: chạy lại tệp này trước rồi mới thêm `"tower", "hunt"` vào danh sách.

## Cấu trúc

| Thư mục | Nội dung |
| --- | --- |
| `src/core/` | Logic thuần TypeScript, không phụ thuộc Phaser, có unit test |
| `src/data/` | Chỉ số cân bằng (JSON) và chuỗi tiếng Việt (`i18n.ts`) |
| `src/game/` | Scene, thực thể và hệ thống Phaser |
| `src/ui/` | HUD, cửa hàng, doanh trại (React) và Zustand store |
| `android/` | Dự án Android của Capacitor |

## Kỹ năng cho Claude

Thư mục `.claude/skills/` chứa các quy trình hay lặp lại, phiên Claude nào mở repo này cũng tự có: `autochess-feature` (nghĩ và làm ý tưởng mới), `autochess-playtest` (chơi thử, chụp hình, đo độ khó), `autochess-ship` (kiểm tra, lưu, đưa lên main), `autochess-art` (vẽ nhân vật bằng AI, kèm `art/paint/`), `autochess-sound` (làm tiếng động).
