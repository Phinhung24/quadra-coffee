import { Inbox } from 'lucide-react';

/** Trạng thái rỗng */
export default function EmptyState({ title = 'Chưa có dữ liệu', message = '', icon }) {
  return (
    <div className="empty">
      <div className="ico">{icon || <Inbox size={26} />}</div>
      <b>{title}</b>
      {message && <div>{message}</div>}
    </div>
  );
}
