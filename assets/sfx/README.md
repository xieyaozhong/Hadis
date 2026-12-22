# 敵人音效

`foes.bin`：三百多段短 mp3 打包成一個檔。開頭 4 個位元組（小端序）是索引長度，接著是 JSON 索引 `{名稱: [[起點, 長度, 循環秒數?], …]}`，後面是音訊本體。由 `js/foesfx.js` 的 `Sfx.load()` 讀取。

## 錄音素材（全部 CC0 1.0）

取自 GitHub 上的整理庫 [lavenderdotpet/CC0-Public-Domain-Sounds](https://github.com/lavenderdotpet/CC0-Public-Domain-Sounds)：

- **rubberduck**（OpenGameArt）：80 CC0 RPG SFX、80 CC0 creature SFX、80 CC0 creature SFX #2、100 CC0 SFX、100 CC0 SFX #2、100 CC0 metal and wood SFX、75 CC0 breaking / falling / hit SFX、40 CC0 water / splash / slime SFX、25 CC0 bang SFX、25 CC0 mud SFX、30 CC0 SFX loops
- **Kenney**（kenney.nl）：RPG Audio、Impact Sounds
- **Ben Burnes**（Abstraction）：Organic Wooshes、Kitchen Knives、Novice Cello、Pill Bottles
- **pauliuw**（OpenGameArt）：Animal or beast sounds

CC0 不要求標示，這裡仍列出來源以示感謝。

## 重新產生

火焰、喉音（馬嘶、烏鴉、笑聲、吟唱）、風、電光與光束由 `build/build.py` 離線合成；每個音效怎麼疊，寫在 `build/recipes.py`。

```
CC0_SOUNDS=/路徑/CC0-Public-Domain-Sounds python3 assets/sfx/build/build.py
```

需要 numpy、scipy 與 ffmpeg。
