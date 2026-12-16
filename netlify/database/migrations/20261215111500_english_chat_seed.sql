-- Update seeded live chat conversation to 100% English

UPDATE chat_sessions
SET last_message_preview = 'Could you please review and approve order VVL-2026-88614? I selected Priority Processing!'
WHERE id = 'chat_demo_minh'
  AND last_message_preview LIKE '%VVL-2026-88614%';

UPDATE chat_messages
SET body = 'Hi VOVELLE team! I just ordered the 2-collar bundle (Red Devil + Pink Angel, order VVL-2026-88614).'
WHERE session_id = 'chat_demo_minh'
  AND body LIKE 'Chào VOVELLE%';

UPDATE chat_messages
SET body = 'Could you please review and approve order VVL-2026-88614? I selected Priority Processing!'
WHERE session_id = 'chat_demo_minh'
  AND body LIKE 'Shop kiểm tra%';
