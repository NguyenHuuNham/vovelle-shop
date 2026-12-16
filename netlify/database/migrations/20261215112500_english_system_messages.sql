-- Translate any historical Vietnamese system chat notifications to 100% English

UPDATE chat_messages
SET body = regexp_replace(
  body,
  '^Đơn ([A-Z0-9-]+) đã được duyệt!.*$',
  'Order \1 has been approved! VOVELLE is inspecting the LED units and preparing your shipment.'
)
WHERE sender_role = 'system'
  AND body LIKE 'Đơn % đã được duyệt!%';

UPDATE chat_messages
SET body = regexp_replace(
  body,
  '^Xin chào (.+), bộ phận xử lý đơn hàng VOVELLE đã mở kênh hỗ trợ trực tiếp cho đơn ([A-Z0-9-]+)\.$',
  'Hi \1, the VOVELLE fulfillment team has opened a direct support channel for order \2.'
)
WHERE sender_role = 'system'
  AND body LIKE 'Xin chào %, bộ phận xử lý đơn hàng VOVELLE đã mở kênh hỗ trợ trực tiếp cho đơn %';

UPDATE chat_messages
SET body = 'Welcome to VOVELLE Live Support! Our team has received your message and will reply shortly.'
WHERE sender_role = 'system'
  AND body LIKE 'Chào mừng bạn đến với VOVELLE Live Support%';

UPDATE chat_sessions
SET last_message_preview = regexp_replace(
  last_message_preview,
  '^Đơn ([A-Z0-9-]+) đã được duyệt!.*$',
  'Order \1 has been approved! VOVELLE is inspecting the LED units and preparing your shipment.'
)
WHERE last_message_preview LIKE 'Đơn % đã được duyệt!%';

UPDATE chat_sessions
SET last_message_preview = regexp_replace(
  last_message_preview,
  '^Xin chào (.+), bộ phận xử lý đơn hàng VOVELLE đã mở kênh hỗ trợ trực tiếp cho đơn ([A-Z0-9-]+)\.$',
  'Hi \1, the VOVELLE fulfillment team has opened a direct support channel for order \2.'
)
WHERE last_message_preview LIKE 'Xin chào %, bộ phận xử lý đơn hàng VOVELLE đã mở kênh hỗ trợ trực tiếp cho đơn %';
