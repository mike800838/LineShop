# 香氛選物購物車

直接開啟 `index.html` 即可試選商品。購物車與備註透過瀏覽器的 localStorage 暫存，重新整理同一個網址後會還原。請將 `index.html`、`style.css`、`catalog.js`、`shop.js` 與 `hero.jpg` 置於同一個資料夾。

## 設定官方 LINE 圖文選單

1. 將更新後的網站檔案部署到 LIFF App 的 HTTPS Endpoint URL。
2. 在 LINE Developers Console 開啟現有 LIFF App，確認 Endpoint URL 指向購物頁，並在 Scope 勾選 `chat_message.write`。
3. 在「慵懶兔兔心靈療癒所」的 LINE Official Account Manager，將圖文選單的訂購按鈕設為「連結」，填入 [此購物頁的 LIFF 網址](https://liff.line.me/2006499149-SIo8pbCl)。
4. 用一般顧客的手機 LINE 帳號，從店家聊天室的圖文選單開啟購物頁並試送一筆訂單。回到聊天室確認訂單訊息，並在 LINE Official Account Manager 的聊天頁面核對收件。

顧客按下「送出訂單到 LINE」後，購物頁呼叫 `liff.sendMessages()`，把 Flex 訂單卡片送到開啟購物頁的一對一聊天室。請將 LIFF 網址提供在店家的聊天室中。LINE 會依開啟來源決定目的地，因此若從其他一對一聊天室開啟，訂單也會送到該聊天室。從外部瀏覽器、群組或 LINE 最近使用紀錄開啟時，頁面會提示回到店家圖文選單。

訂單卡片包含品類、商品、款式、數量、單價、小計、總計及選填備註。金額以新台幣顯示。LINE 回報成功後才清除已送出的購物車。透過 LIFF 送出 Flex Message 時，LINE 不會發出 webhook 事件。

[LIFF App 設定](https://developers.line.biz/en/docs/liff/registering-liff-apps/) · [`liff.sendMessages()` 的條件](https://developers.line.biz/en/reference/liff/#send-messages)

## 首頁情境照

`hero.jpg` 由內建 imagegen 工具產生並轉為 JPEG。生成提示為「香氛購物頁的橫幅靜物攝影。暖色窗光照在米色灰泥檯面上，擺放點燃的象牙色柱蠟、琥珀色滴管瓶、噴霧瓶與淡粉浴鹽玻璃罐，右側延伸橄欖枝。淡暖中性色、細微底片質感，採近距離側拍，為裁切保留空間。無文字、標籤或商標。」
