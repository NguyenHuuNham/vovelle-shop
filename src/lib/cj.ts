// src/lib/cj.ts
const CJ_BASE_URL = 'https://developers.cjdropshipping.com/api2.0/v1';

interface CjOrderItem {
  vid: string;
  quantity: number;
}

interface CjCreateOrderInput {
  orderNumber: string;
  shippingCountryCode: string;
  shippingProvince: string;
  shippingCity: string;
  shippingAddress: string;
  shippingCustomerName: string;
  shippingZip: string;
  shippingPhone: string;
  logisticName?: string;
  products: CjOrderItem[];
}

export async function createCjOrder(input: CjCreateOrderInput) {
  const apiKey = process.env.CJ_API_KEY;
  if (!apiKey) {
    throw new Error('Thiếu biến môi trường CJ_API_KEY trên Netlify');
  }

  let accessToken = process.env.CJ_ACCESS_TOKEN;

  if (!accessToken) {
    const tokenRes = await fetch(`${CJ_BASE_URL}/authentication/getAccessToken`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ apiKey }),
    });
    const tokenData = await tokenRes.json();
    if (!tokenData.result || !tokenData.data?.accessToken) {
      throw new Error(`Lỗi lấy token CJ: ${tokenData.message || 'Unknown error'}`);
    }
    accessToken = tokenData.data.accessToken;
  }

  const orderRes = await fetch(`${CJ_BASE_URL}/shopping/order/createOrderV2`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'CJ-Access-Token': accessToken as string,
    },
    body: JSON.stringify({
      orderNumber: input.orderNumber,
      shippingZip: input.shippingZip,
      shippingCountryCode: input.shippingCountryCode,
      shippingCountry: input.shippingCountryCode,
      shippingProvince: input.shippingProvince,
      shippingCity: input.shippingCity,
      shippingAddress: input.shippingAddress,
      shippingCustomerName: input.shippingCustomerName,
      shippingPhone: input.shippingPhone,
      logisticName: input.logisticName || 'CJPacket Ordinary',
      fromCountryCode: 'CN',
      products: input.products,
    }),
  });

  return await orderRes.json();
}
