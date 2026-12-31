export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export const ROLES = {
  EMPLOYEE:      'EMPLOYEE',
  SUPPORT_AGENT: 'SUPPORT_AGENT',
  MANAGER:       'MANAGER',
  ADMIN:         'ADMIN',
}

export const REQUEST_STATUS = {
  NEW:                   'NEW',
  ASSIGNED:              'ASSIGNED',
  IN_PROGRESS:           'IN_PROGRESS',
  WAITING_FOR_EMPLOYEE:  'WAITING_FOR_EMPLOYEE',
  RESOLVED:              'RESOLVED',
  CLOSED:                'CLOSED',
  REOPENED:              'REOPENED',
  CANCELLED:             'CANCELLED',
}

export const PRIORITY = {
  LOW:      'LOW',
  MEDIUM:   'MEDIUM',
  HIGH:     'HIGH',
  CRITICAL: 'CRITICAL',
}

export const BLOCKER_STATUS = {
  ACTIVE:    'ACTIVE',
  MITIGATED: 'MITIGATED',
  RESOLVED:  'RESOLVED',
  ESCALATED: 'ESCALATED',
}

export const STATUS_COLORS = {
  NEW:                  '#3B82F6',
  ASSIGNED:             '#8B5CF6',
  IN_PROGRESS:          '#F59E0B',
  WAITING_FOR_EMPLOYEE: '#6B7280',
  RESOLVED:             '#10B981',
  CLOSED:               '#6B7280',
  REOPENED:             '#EF4444',
  CANCELLED:            '#9CA3AF',
}

export const PRIORITY_COLORS = {
  LOW:      '#10B981',
  MEDIUM:   '#F59E0B',
  HIGH:     '#F97316',
  CRITICAL: '#EF4444',
}

export const STATUS_LABELS = {
  NEW:                  'New',
  ASSIGNED:             'Assigned',
  IN_PROGRESS:          'In Progress',
  WAITING_FOR_EMPLOYEE: 'Waiting',
  RESOLVED:             'Completed',
  CLOSED:               'Closed',
  REOPENED:             'Reopened',
  CANCELLED:            'Cancelled',
}
