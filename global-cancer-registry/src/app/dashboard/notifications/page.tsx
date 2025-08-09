export default function NotificationsPage() {
  const notifications = [
    { id: 1, text: "Your case (NHL) received a message from Dr. Santos" },
    { id: 2, text: "Analytics updated: global HL response rate +3%" },
  ];
  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-indigo-100 px-6 py-10">
      <div className="max-w-3xl mx-auto bg-white/80 backdrop-blur rounded-2xl border border-white/30 shadow p-6">
        <h1 className="text-2xl font-semibold text-sky-900 mb-4">Notifications</h1>
        <ul className="space-y-3">
          {notifications.map((n)=> (
            <li key={n.id} className="rounded-lg border border-sky-200 bg-white px-4 py-3 text-sky-900">{n.text}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}