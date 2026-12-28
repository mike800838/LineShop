// 部署前填入 LIFF ID。收件模式預設為 LINE 的收件人選擇器。
const shopConfig = {
  liffId: '2006499149-SIo8pbCl',
  // 若從店家的 LINE 聊天室開啟 LIFF，可設為 'currentChat'。
  deliveryMode: 'picker'
};

const products = [
  { id: 'large-candle', category: '蠟燭', name: '大燭', price: 650, options: ['光', '幸福', '森林裡呼吸', '解憂', '大吉大利', '全新的開始', '自信發光', '自己'] },
  { id: 'petal-candle', category: '蠟燭', name: '花瓣燭', price: 1480, options: ['光', '幸福', '森林', '大吉大利', '心輪', '解憂', '自己'] },
  { id: 'chakra-candle', category: '蠟燭', name: '脈輪燭', price: 580, options: ['心輪'] },
  { id: 'salt-bag', category: '魔法鹽', name: '袋裝', price: 300, options: ['淨', '財', '穩', '樂', '戀', '定', '祈', '端午'] },
  { id: 'salt-flower', category: '魔法鹽', name: '花罐', price: 1480, options: ['淨', '財', '穩', '樂'] },
  { id: 'salt-small', category: '魔法鹽', name: '小罐', price: 300, options: ['淨', '財', '穩', '樂'] },
  { id: 'spray-30', category: '噴霧', name: '30ml', price: 580, options: ['幸福', '森林裡呼吸', '大吉大利', '穩心力量', '自信發光', '心。甦醒', '解憂', '回到靜謐', '田田-甜', '田田-家', '綻放靈魂之光', '創生之泉', '心輪'] },
  { id: 'spray-50', category: '噴霧', name: '50ml', price: 850, options: ['最強氣場'] },
  { id: 'oil-10', category: '純精油', name: '10ml', price: 850, options: ['幸福', '解憂'] },
  { id: 'oil-30', category: '純精油', name: '30ml', price: 2380, options: ['幸福', '解憂'] }
];
