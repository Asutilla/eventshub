(function (global) {
  'use strict';
  global.EP.options = {
    categories: ['Academic', 'Workshop', 'Community', 'Social', 'Competition', 'Other'],
    statuses: ['Planning', 'Confirmed', 'In Progress', 'Completed'],
    taskStatuses: ['Todo', 'Completed'],
    venues: ['University Auditorium', 'Campus Conference Room', 'University Gymnasium',
      'Innovation Classroom 302', 'Student Center Hall', 'Library Forum'],
    aiSuggestions: [
      { id: 'requirements', label: 'Suggest event requirements', icon: 'list-checks' },
      { id: 'delegation', label: 'Suggest task delegation', icon: 'users' },
      { id: 'schedule', label: 'Suggest a preparation schedule', icon: 'calendar-days' },
      { id: 'gaps', label: 'Identify incomplete requirements', icon: 'scan-search' }
    ]
  };
})(window);
