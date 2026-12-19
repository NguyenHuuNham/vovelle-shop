import {
  NextResponse
} from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { page, referrer } = body;
    const token = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;

    if (!token || !chatId) {
      return NextResponse.json(
        { error: 'Thiếu cấu hình bot' },
        { status: 500 }
      );
    }

    const message = `🔔 *Có khách truy cập mới!*\n\nTrang: ${
      page || 'Trang chủ'
    }\nNguồn: ${referrer || 'Truy cập trực tiếp'}`;

    await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: message,
        parse_mode: 'Markdown',
      }),
    });

    return NextResponse.json({ status: 'ok' });
  } catch (error) {
    return NextResponse.json({ error: 'Lỗi server' }, { status: 500 });
  }
}
