export function visibleFilter(user) {
  if (user.role === 'admin') return {};
  if (user.role === 'citizen') return { 'reporters.user': user._id };
  if (user.rank === 'head') return { category: user.department, level: { $gte: 1 } };
  return { category: user.department, ward: user.ward };
}

export function canAct(user, complaint) {
  if (user.role === 'admin') return true;
  if (user.role !== 'officer' || complaint.category !== user.department) return false;
  if (user.rank === 'head') return complaint.level >= 1;
  return complaint.ward === user.ward && complaint.level === 0;
}
