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

    // Lấy IP từ header (ưu tiên header của Netlify)
    const forwarded =
      request.headers.get('x-nf-client-connection-ip') ||
      request.headers.get('x-forwarded-for');
    let ip = '';

    if (forwarded) {
      ip = forwarded.split(',')[0].trim();
    } else {
      ip = request.headers.get('x-real-ip') ?? 'không xác định';
    }

    // Lấy thông tin khu vực và nhà mạng từ ipwho.is (không cần token)
    let location = 'Không xác định';
    let isp = 'Không xác định';

    if (ip && ip !== 'không xác định') {
      try {
        const geoRes = await fetch(`https://ipwho.is/${ip}`);
        if (geoRes.ok) {
          const geoData = await geoRes.json();
          if (geoData.success) {
            const parts = [geoData.city, geoData.region, geoData.country].filter(Boolean);
            if (parts.length > 0) {
              location = parts.join(', ');
            }
            if (geoData.connection?.isp) {
              isp = geoData.connection.isp;
            }
          }
        }
      } catch (e) {
        // Nếu tra cứu lỗi vẫn tiếp tục gửi thông báo
      }
    }

    const message = `
🔔 Có khách truy cập mới!

📄 Trang: ${page || '/'}
🔗 Nguồn: ${referrer || 'Truy cập trực tiếp'}
🌐 IP: ${ip}
📍 Khu vực: ${location}
📡 Nhà mạng: ${isp}
    `.trim();

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        chat_id: chatid,
        text: message,
      }),
    });

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    return NextResponse.json({ error: 'Máy chủ lỗi' }, { status: 500 });
  }
}
