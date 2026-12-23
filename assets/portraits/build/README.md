# 第四章立繪的產生方式

後加入的六位神明、對應的信物和 48 張祝福已改用新插畫。這裡的 gods.py、items3.py、powers.py 保留早期版本，重新產生圖檔時請避免覆蓋目前使用的插畫和 faces2.webp 後六列。

需要 Python 3、numpy、opencv-python。

- `paint.py`：繪圖核心。每個部件先算高度圖，再打光、加鱗片、描墨線與逆光
- `heads.py`：共用的側臉龍頭（張口角度、眼神、眉骨、舌頭都是參數）
- `beithir.py`、`ramhorn.py`、`oilliph.py`、`ddraig.py`、`caoranach.py`、`meiche.py`：各自輸出 928×1160 的四格表情（平常、微笑／嚴厲、張口）
- `people.py`：四位新住民（格拉斯提格、斯卡哈、綠騎士、米爾丁）的半身像
- `gods.py`：後來現身的六位神明（凱麗德溫、科爾努諾斯、奧格瑪、阿麗安蘿德、努阿達、安格斯）
- `items.py`、`items2.py`、`items3.py`：十六件信物，544×544
- `powers.py`：六位神明的 36 個祝福與 12 個雙神祝福，416×416，轉成 WebP 放到 `assets/powers/`

輸出是 PNG，再轉成 WebP 放到 `assets/portraits/` 與 `assets/items/`；頭像裁成 120×120 排進 `faces2.webp`（每列一位，順序見 `js/portrait.js` 的 `PT_ROWS2`）。
