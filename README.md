# 香氛選物購物車

直接開啟 `index.html` 即可試選商品。購物車與備註透過瀏覽器的 localStorage 暫存，重新整理同一個網址後會還原。請將 `index.html`、`style.css`、`catalog.js`、`shop.js` 與 `hero.jpg` 置於同一個資料夾。

## 啟用 LINE 送單

1. 把上述五個檔案部署到同一個 HTTPS 網址。
2. 在 LINE Developers Console 的 LINE Login channel 新增 LIFF App，把 Endpoint URL 設為購物頁的完整 HTTPS 網址。
3. 複製 LIFF ID，填入 `catalog.js` 的 `shopConfig.liffId`，再部署更新的檔案。
4. 依下面的收件方式設定 LINE。從手機 LINE 開啟 LIFF URL，試送一筆訂單，並在店家聊天室確認收到訊息。

### 收件人選擇器（預設）

維持 `deliveryMode: 'picker'`，並在 LINE Developers Console 的 LIFF 分頁啟用 shareTargetPicker。送出時，請顧客只勾選店家的聊天室。官方帳號可出現在近期對話的「聊天」區，因此此模式保留「聊天」區及多選功能。顧客如找不到店家官方帳號，可先與店家互傳訊息，再從「聊天」區選取。

### 從店家的一對一聊天室送出

把 `deliveryMode` 改成 `'currentChat'`，並在 LIFF App 的 Scope 勾選 `chat_message.write`。把 LIFF URL 貼在店家的一對一 LINE 聊天室，讓顧客點開該聊天室內的連結。按下送出並確認聊天室後，會呼叫 `liff.sendMessages()` 將訂單傳到開啟購物頁的聊天室。

訂單以 LINE 文字訊息傳送，包含品類、商品、款式、數量、單價、小計、總計及選填備註。金額以新台幣顯示。LINE 回報成功後才清除已送出的購物車。

[新增 LIFF App](https://developers.line.biz/en/docs/liff/registering-liff-apps/) · [在 LIFF 中傳送 LINE 訊息](https://developers.line.biz/en/docs/liff/developing-liff-apps/#sending-messages-to-the-current-chat-room)

## 首頁情境照

`hero.jpg` 由內建 imagegen 工具產生並轉為 JPEG。生成提示為「香氛購物頁的橫幅靜物攝影。暖色窗光照在米色灰泥檯面上，擺放點燃的象牙色柱蠟、琥珀色滴管瓶、噴霧瓶與淡粉浴鹽玻璃罐，右側延伸橄欖枝。淡暖中性色、細微底片質感，採近距離側拍，為裁切保留空間。無文字、標籤或商標。」
