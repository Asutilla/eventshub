/* ==========================================================================
   Mock data — clearly labelled demonstration records. No backend involved.
   Currency values are stored as integer cents throughout the application.
   ========================================================================== */

(function (global) {
  'use strict';

  var TEAM = [
    { id: 'member-1', name: 'Demo Member 1', initials: 'DM1', role: 'Student officer (demo)' },
    { id: 'member-2', name: 'Demo Member 2', initials: 'DM2', role: 'Student officer (demo)' },
    { id: 'member-3', name: 'Demo Member 3', initials: 'DM3', role: 'Organizer (demo)' },
    { id: 'member-4', name: 'Demo Member 4', initials: 'DM4', role: 'Organizer (demo)' }
  ];

  var CATEGORIES = ['Academic', 'Workshop', 'Community', 'Social', 'Competition', 'Other'];
  var STATUSES = ['Planning', 'Confirmed', 'In Progress', 'Completed'];
  var TASK_STATUSES = ['Pending', 'In Progress', 'Completed'];
  var PRIORITIES = ['Low', 'Medium', 'High'];
  var VENUES = [
    'University Auditorium', 'Campus Conference Room', 'University Gymnasium',
    'Innovation Classroom 302', 'Student Center Hall', 'Library Forum'
  ];

  var EVENTS = [
    {
      id: 'evt-roundtable', title: 'Design Systems Roundtable', category: 'Workshop',
      description: 'A student-led roundtable on building consistent, accessible design systems for campus projects.',
      date: '2026-12-02', startTime: '09:30', endTime: '11:30', venue: 'University Auditorium',
      status: 'Confirmed', attendees: 34, budgetCents: 1250000, organizer: 'Demo Event Team', progress: 72
    },
    {
      id: 'evt-pitch-demo', title: 'Founders Pitch & Demo Day', category: 'Competition',
      description: 'Student teams present prototypes and receive feedback from a panel of faculty and peers.',
      date: '2026-12-06', startTime: '14:00', endTime: '17:00', venue: 'Campus Conference Room',
      status: 'Confirmed', attendees: 52, budgetCents: 1880000, organizer: 'Demo Event Team', progress: 58
    },
    {
      id: 'evt-appreciation', title: 'Student Leaders Appreciation Night', category: 'Social',
      description: 'An evening recognizing the work of student officers and organization volunteers.',
      date: '2026-12-11', startTime: '18:30', endTime: '21:00', venue: 'University Gymnasium',
      status: 'In Progress', attendees: 24, budgetCents: 960000, organizer: 'Demo Event Team', progress: 41
    },
    {
      id: 'evt-ai-lab', title: 'AI Workflow Hands-on Lab', category: 'Academic',
      description: 'A practical session exploring responsible AI-assisted workflows for student projects.',
      date: '2026-12-18', startTime: '10:00', endTime: '13:00', venue: 'Innovation Classroom 302',
      status: 'Planning', attendees: 18, budgetCents: 740000, organizer: 'Demo Event Team', progress: 26
    }
  ];

  var REQUIREMENTS = [
    { id: 'req-r-1', eventId: 'evt-roundtable', name: 'Venue reservation', description: 'Confirm auditorium booking and setup time.', costCents: 0, deadline: '2026-11-20', done: true },
    { id: 'req-r-2', eventId: 'evt-roundtable', name: 'Equipment preparation', description: 'Projector, microphones and recording setup.', costCents: 180000, deadline: '2026-11-26', done: true },
    { id: 'req-r-3', eventId: 'evt-roundtable', name: 'Event materials', description: 'Printed worksheets and name cards.', costCents: 95000, deadline: '2026-11-29', done: true },
    { id: 'req-r-4', eventId: 'evt-roundtable', name: 'Participant registration', description: 'Open the sign-up form and confirm the attendee list.', costCents: 0, deadline: '2026-12-01', done: false },
    { id: 'req-r-5', eventId: 'evt-roundtable', name: 'Food and refreshments', description: 'Light snacks for attendees.', costCents: 120000, deadline: '2026-12-01', done: false },
    { id: 'req-r-6', eventId: 'evt-roundtable', name: 'Technical setup', description: 'Rehearse the presentation flow on site.', costCents: 0, deadline: '2026-12-02', done: false },

    { id: 'req-p-1', eventId: 'evt-pitch-demo', name: 'Venue reservation', description: 'Reserve the conference room for the full afternoon.', costCents: 0, deadline: '2026-11-24', done: true },
    { id: 'req-p-2', eventId: 'evt-pitch-demo', name: 'Judging panel invitations', description: 'Invite faculty and peer reviewers.', costCents: 0, deadline: '2026-11-30', done: false },
    { id: 'req-p-3', eventId: 'evt-pitch-demo', name: 'Participant registration', description: 'Collect team registrations and pitches.', costCents: 0, deadline: '2026-12-03', done: true },
    { id: 'req-p-4', eventId: 'evt-pitch-demo', name: 'Prizes and certificates', description: 'Prepare recognition items for finalists.', costCents: 210000, deadline: '2026-12-05', done: false },

    { id: 'req-a-1', eventId: 'evt-appreciation', name: 'Venue reservation', description: 'Reserve the gymnasium and seating layout.', costCents: 0, deadline: '2026-11-25', done: true },
    { id: 'req-a-2', eventId: 'evt-appreciation', name: 'Food and refreshments', description: 'Dinner order and dietary requirements.', costCents: 320000, deadline: '2026-12-07', done: false },
    { id: 'req-a-3', eventId: 'evt-appreciation', name: 'Awards and materials', description: 'Certificates and recognition packages.', costCents: 140000, deadline: '2026-12-09', done: false },

    { id: 'req-l-1', eventId: 'evt-ai-lab', name: 'Computer lab booking', description: 'Confirm classroom and device availability.', costCents: 0, deadline: '2026-12-05', done: true },
    { id: 'req-l-2', eventId: 'evt-ai-lab', name: 'Technical setup', description: 'Prepare demo accounts and sample datasets.', costCents: 0, deadline: '2026-12-15', done: false },
    { id: 'req-l-3', eventId: 'evt-ai-lab', name: 'Event materials', description: 'Handout sheets for participants.', costCents: 60000, deadline: '2026-12-16', done: false }
  ];

  var TASKS = [
    { id: 'task-r-1', eventId: 'evt-roundtable', title: 'Confirm speaker lineup', description: 'Reach out to student speakers and confirm the agenda.', assigneeId: 'member-1', dueDate: '2026-11-28', priority: 'High', status: 'Completed' },
    { id: 'task-r-2', eventId: 'evt-roundtable', title: 'Prepare registration form', description: 'Publish the form and share it with organizations.', assigneeId: 'member-2', dueDate: '2026-11-30', priority: 'Medium', status: 'In Progress' },
    { id: 'task-r-3', eventId: 'evt-roundtable', title: 'Design session worksheets', description: 'Lay out the roundtable discussion guide.', assigneeId: 'member-3', dueDate: '2026-12-01', priority: 'Medium', status: 'Pending' },
    { id: 'task-r-4', eventId: 'evt-roundtable', title: 'Test audio equipment', description: 'Check microphones and projector before the event.', assigneeId: 'member-4', dueDate: '2026-12-02', priority: 'High', status: 'Pending' },

    { id: 'task-p-1', eventId: 'evt-pitch-demo', title: 'Send panel invitations', description: 'Invite judges and confirm availability.', assigneeId: 'member-1', dueDate: '2026-11-29', priority: 'High', status: 'In Progress' },
    { id: 'task-p-2', eventId: 'evt-pitch-demo', title: 'Collect team registrations', description: 'Track submissions and presentation order.', assigneeId: 'member-2', dueDate: '2026-12-03', priority: 'Medium', status: 'Completed' },
    { id: 'task-p-3', eventId: 'evt-pitch-demo', title: 'Prepare score sheets', description: 'Create judging criteria handouts.', assigneeId: 'member-3', dueDate: '2026-12-05', priority: 'Low', status: 'Pending' },

    { id: 'task-a-1', eventId: 'evt-appreciation', title: 'Confirm catering order', description: 'Finalize menu and headcount.', assigneeId: 'member-4', dueDate: '2026-12-07', priority: 'High', status: 'In Progress' },
    { id: 'task-a-2', eventId: 'evt-appreciation', title: 'Write recognition messages', description: 'Prepare short remarks for each honoree.', assigneeId: 'member-1', dueDate: '2026-12-09', priority: 'Medium', status: 'Pending' },
    { id: 'task-a-3', eventId: 'evt-appreciation', title: 'Set up seating plan', description: 'Draft the room layout.', assigneeId: 'member-2', dueDate: '2026-12-10', priority: 'Low', status: 'Completed' },

    { id: 'task-l-1', eventId: 'evt-ai-lab', title: 'Prepare demo dataset', description: 'Create sample data for the hands-on exercise.', assigneeId: 'member-3', dueDate: '2026-12-14', priority: 'High', status: 'Pending' },
    { id: 'task-l-2', eventId: 'evt-ai-lab', title: 'Publish participant guide', description: 'Share the pre-session reading list.', assigneeId: 'member-4', dueDate: '2026-12-16', priority: 'Medium', status: 'Pending' }
  ];

  var AI_SUGGESTIONS = [
    { id: 'requirements', label: 'Suggest event requirements', icon: 'list-checks' },
    { id: 'delegation', label: 'Suggest task delegation', icon: 'users' },
    { id: 'schedule', label: 'Suggest a preparation schedule', icon: 'calendar-days' },
    { id: 'gaps', label: 'Identify incomplete requirements', icon: 'scan-search' }
  ];

  global.EP = global.EP || {};
  global.EP.MOCK_DATA = {
    isMockData: true,
    team: TEAM,
    categories: CATEGORIES,
    statuses: STATUSES,
    taskStatuses: TASK_STATUSES,
    priorities: PRIORITIES,
    venues: VENUES,
    events: EVENTS,
    requirements: REQUIREMENTS,
    tasks: TASKS,
    aiSuggestions: AI_SUGGESTIONS
  };
})(window);
