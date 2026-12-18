import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttendanceCsv,
  buildDepartmentStats,
  buildSeries,
  classifyArrivalStatus,
  computeAverageArrival,
  computeTodayRows,
} from './analytics';
import { AttendanceLog, Employee } from '../types';

const sampleEmployees: Employee[] = [
  {
    id: 1,
    full_name: 'Aziz Karimov',
    employee_id_number: 'DA-001',
    position: 'Muhandis',
    department: 'Axborot texnologiyalari',
    phone: '+998901112233',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: null,
    face_update_required: false,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    embeddings_count: 3,
    quality_score: 0.96,
    avatar_seed: 1,
  },
  {
    id: 2,
    full_name: 'Nilufar Tursunova',
    employee_id_number: 'DA-002',
    position: 'Hisobchi',
    department: 'Moliya',
    phone: '+998901112244',
    expected_arrival_time: '09:00',
    expected_departure_time: '18:00',
    photo_path: null,
    face_updated_at: null,
    face_update_required: false,
    is_active: true,
    created_at: '2026-01-01T00:00:00Z',
    embeddings_count: 3,
    quality_score: 0.94,
    avatar_seed: 2,
  },
];

const ref = new Date(2026, 11, 18, 10, 0, 0);

const sampleLogs: AttendanceLog[] = [
  {
    id: 10,
    employee_id: 1,
    employee_name: 'Aziz Karimov',
    employee_position: 'Muhandis',
    employee_id_number: 'DA-001',
    is_known: true,
    camera_id: 'cam_in',
    direction: 'IN',
    status: 'on_time',
    confidence: 0.93,
    snapshot_path: null,
    frame_path: null,
    bbox: [10, 10, 100, 120],
    timestamp: new Date(2026, 11, 18, 8, 50, 0).toISOString(),
    avatar_seed: 1,
  },
  {
    id: 11,
    employee_id: 2,
    employee_name: 'Nilufar Tursunova',
    employee_position: 'Hisobchi',
    employee_id_number: 'DA-002',
    is_known: true,
    camera_id: 'cam_in',
    direction: 'IN',
    status: 'late',
    confidence: 0.91,
    snapshot_path: null,
    frame_path: null,
    bbox: [12, 12, 110, 130],
    timestamp: new Date(2026, 11, 18, 9, 20, 0).toISOString(),
    avatar_seed: 2,
  },
];

test('computeTodayRows classifies first_in and absent correctly', () => {
  const rows = computeTodayRows(sampleEmployees, sampleLogs);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].day_status, 'on_time');
  assert.equal(rows[1].day_status, 'late');
  const absentRows = computeTodayRows(sampleEmployees, []);
  assert.equal(absentRows[0].day_status, 'absent');
});

test('computeAverageArrival averages arrival times accurately', () => {
  const rows = computeTodayRows(sampleEmployees, sampleLogs);
  assert.equal(computeAverageArrival(rows), '09:05');
  assert.equal(computeAverageArrival([]), '—');
});

test('buildDepartmentStats groups employees by department', () => {
  const rows = computeTodayRows(sampleEmployees, sampleLogs);
  const stats = buildDepartmentStats(rows);
  assert.equal(stats.length, 2);
  assert.equal(stats.find((s) => s.department === 'Moliya')?.late, 1);
  assert.equal(stats.find((s) => s.department === 'Axborot texnologiyalari')?.onTime, 1);
});

test('buildSeries produces weekly points and respects absent count', () => {
  const series = buildSeries(sampleLogs, sampleEmployees, 'weekly', 'uz', ref);
  assert.equal(series.length, 7);
  const todayPoint = series[series.length - 1];
  assert.equal(todayPoint.onTime, 1);
  assert.equal(todayPoint.late, 1);
  assert.equal(todayPoint.absent, 0);
});

test('classifyArrivalStatus distinguishes on-time and late', () => {
  assert.equal(classifyArrivalStatus(new Date(2026, 11, 18, 8, 59, 0).toISOString(), '09:00'), 'on_time');
  assert.equal(classifyArrivalStatus(new Date(2026, 11, 18, 9, 1, 0).toISOString(), '09:00'), 'late');
});

test('buildAttendanceCsv outputs valid header and escaped rows', () => {
  const rows = computeTodayRows(sampleEmployees, sampleLogs);
  const csv = buildAttendanceCsv(rows);
  const lines = csv.split('\n');
  assert.equal(lines.length, 3);
  assert.ok(lines[0].includes('F.I.Sh.'));
  assert.ok(lines[1].includes('Aziz Karimov'));
});
