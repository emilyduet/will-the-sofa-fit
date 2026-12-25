# 沙發搬得進去嗎｜買沙發、冰箱、床墊之前，先在手機上試搬一次

> Will the sofa fit? Enter the furniture and your door, hallway corner and elevator sizes; it searches every angle, shows a 3D animation of how to move it, and tells you the largest size you can buy. Includes a 7-level Rapier moving game. Traditional Chinese UI, no sign-up. Made by Claude Opus 5.6.

輸入家具和你家的尺寸，馬上知道進不進得了房門、轉不轉得過走廊、塞不塞得進電梯，還會演一次怎麼搬，並告訴你最大可以買到幾公分。另外有 7 關「自己搬搬看」小遊戲。

**直接用（手機、電腦都可以，不用下載、不用註冊）：https://emilyduet.github.io/will-the-sofa-fit/**

影片：https://youtu.be/CS6cvnnIqRw

![搬得進去，但只剩 2 公分](media/fit.jpg)

## 怎麼用

1. 在「家具」輸入寬、深、高（公分），可以直接貼「210x88x76」。也有沙發、床墊、冰箱、衣櫃等常見尺寸可以點。
2. 到「房門」、「轉角」、「電梯」輸入你家的尺寸，沒有的關卡可以關掉。預設值只是常見大小，請自己量，量最窄的地方。
3. 看「結果」：大字會說剩幾公分，或卡在哪裡、多幾公分。按「演一次」看怎麼轉進去。
4. 卡住的時候，看「最大可以買到幾公分」，點一下就換成那個尺寸再算一次。
5. 「試搬」是小遊戲：用手指拖沙發轉過走廊，第 7 關就是你家的轉角。

| 轉過走廊 | 手機直式 |
|---|---|
| ![轉過走廊](media/corner.jpg) | ![手機直式](media/phone.jpg) |

## 我們的實測

- Claude Opus 5.6 做這一個花了 41 分 57 秒，輸出 197,022 個 token，網頁程式 568 行。
- 走廊轉角 2,000 題，跟數學公式比：最多差 0.01 公分，答錯 0 題。
- 房門和電梯 120 題，跟另外寫的「每個位置、每個角度都試一遍」程式比：120 題都一致，沒有一題把搬不進去說成可以。
- 常見電梯（門 80、車廂 140×110、高 230）配深 88、高 76 的沙發：寬 210 剩 2 公分，寬 213 就卡住。
- 空白、負數、中文數字、網頁程式碼都試過，會用一句話告訴你怎麼改。
- 還沒測過：真的搬一張沙發來對答案。它把家具當成方盒子，沒有算把手、消防箱、扶手和人站的位置。
- 用電腦模擬的手機觸控（390x844）和滑鼠（1280x720）玩過，沒有在每一種實體手機上測過，有問題歡迎開 issue。

## 踩到的坑

- **第一次跟公式比，差了 202.8 公分**：角度變成負的時候，正負號寫錯。
- **字說寬度太寬，畫面卻是平平撞在門上**：改成真的立起來、斜斜卡住，字和畫面才對得起來。
- **小遊戲第 4、5 關根本過不去**：寫一個找路的小程式去試每一關才發現，把門放寬、沙發改小。

## 自己改

1. 按右上角 Code → Download ZIP，解壓縮。
2. 在資料夾裡開一個本機網站（直接點兩下 index.html 不行，瀏覽器會擋）：有 Python 就執行 `python -m http.server 8000`，再打開 http://localhost:8000 。
3. 把 `prompt.txt` 和 `KIT.md` 貼給 Claude Code，說你想改什麼。

網址加 `?demo=1` 會自動示範，加 `?perf=1` 會顯示 fps 和物理花的時間。

## 裡面有什麼

- `index.html`：整個網頁
- `vendor/kit.js`：我們寫的小工具，把畫面、物理、聲音接起來（用法看 `KIT.md`）
- `prompt.txt`：給 Claude 的題目原文
- `design-notes.md`：Claude 做完自己寫的筆記
- `vendor/rapier`、`vendor/tone`、`vendor/three`：原專案的檔案和授權

## 授權

我們寫的部分採 [CC BY-NC 4.0](LICENSE)：歡迎玩、改、分享，請標示 EmilyDuet 並附上這個專案的連結，不可以商業使用。

[Rapier](https://github.com/dimforge/rapier.js)（Apache-2.0）、[Tone.js](https://github.com/Tonejs/Tone.js)（MIT）、[three.js](https://github.com/mrdoob/three.js)（MIT）照原專案的授權。這是個人研究作品，跟這三個專案沒有合作關係。

製作：[EmilyDuet](https://www.youtube.com/channel/UC3T-DiCgDp4_JdcTGE6ZIFQ)
