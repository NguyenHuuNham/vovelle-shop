import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { page, referrer } = body;

    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatid = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatid) {
      return NextResponse.json(
        { error: 'Thiếu cấu hình bot' },
        { status: 500 }
      );
    }

    // Lấy IP từ header để tương thích Next.js 15
    const forwarded = request.headers.get('x-forwarded-for');
    let ip = '';

    if (forwarded) {
      ip = forwarded.split(',')[0].trim();
    } else {
      ip = request.headers.get('x-real-ip') ?? 'không xác định';
    }

    // Lấy thông tin vị trí từ ipinfo.io
    let location = 'Không xác định';
    try {
      const ipinfoRes = await fetch(
        `https://ipinfo.io/${ip}?token=${process.env.IPINFO_TOKEN}`
      );
      if (ipinfoRes.ok) {
        const ipinfoData = await ipinfoRes.json();
        location = `${ipinfoData.city || 'Ẩn danh'}, ${ipinfoData.country || ''}`.trim();
      }
    } catch (e) {
      // Nếu ipinfo error vẫn tiếp tục gửi thông báo mà không hiển thị location
    }

    const message = `
🔔 Có khách truy cập mới!

Trang: ${page || ''}
Nguồn: ${referrer || 'Truy cập trực tiếp'}

📍 Vị trí: ${location}
    `.trim();

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatid,
        text: message,
        parse_mode: 'Markdown',
      }),
    });

    return NextResponse.json({ status: 'ok'
      },
