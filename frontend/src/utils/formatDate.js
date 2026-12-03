export function formatRelativeDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

  const targetDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  if (targetDay.getTime() === today.getTime()) {
    return "Today";
  }
  if (targetDay.getTime() === yesterday.getTime()) {
    return "Yesterday";
  }
  if (targetDay >= weekAgo) {
    return date.toLocaleDateString(undefined, { weekday: "long" });
  }
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export function groupConversationsByDate(conversations) {
  const groups = {};
  conversations.forEach(conv => {
    const key = formatRelativeDate(conv.updatedAt || conv.createdAt);
    if (!groups[key]) groups[key] = [];
    groups[key].push(conv);
  });
  return groups;
}