import test from 'node:test';
import assert from 'node:assert/strict';
import {events,ageOn,distanceFor,isOpen,countdown,categories} from '../src/events.js';
test('real event dates, deadlines and categories',()=>{assert.equal(events[0].date,'2027-01-03');assert.deepEqual(events.map(e=>e.id),['tarsali']);assert.deepEqual(categories.map(c=>c.count*150),[150,150,300])});
test('age calculation and invalid dates',()=>{assert.equal(ageOn('2009-01-04','2027-01-03'),17);assert.equal(ageOn('2009-01-03','2027-01-03'),18);assert.equal(ageOn('2020-02-31','2027-01-03'),null)});
test('all distance boundaries',()=>{assert.deepEqual([2,3,6,7,10,11,14,15,17,18,60].map(distanceFor),[null,200,200,600,600,1200,1200,1500,1500,3000,3000])});
test('deadline is Indian local time',()=>{assert.equal(isOpen(events[0],Date.parse('2026-12-27T18:29:59Z')),true);assert.equal(isOpen(events[0],Date.parse('2026-12-27T18:30:00Z')),false)});

test('countdown ends at midnight IST', () => {
  const end = Date.parse('2026-12-27T18:30:00Z')
  assert.equal(countdown(events[0], end - 90061000), '1d 01:01:01 left to register')
  assert.equal(countdown(events[0], end - 1), '00:00:01 left to register')
  assert.equal(countdown(events[0], end), 'Registration closed')
})
