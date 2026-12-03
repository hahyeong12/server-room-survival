"""Issue #11 (release polish) through the 3D adapter."""
import tempfile
import unittest
from pathlib import Path

from engine.adapter import GameHost, ActionError


class RejectedProposalTests(unittest.TestCase):
    """P0: after the customer rejects an alternative, the original contract stays and its plans are selectable."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='srs3d-polish-')
        self.addCleanup(self.temp.cleanup)
        self.host = GameHost(Path(self.temp.name))
        self.addCleanup(self.host.shutdown)

    def _rejected(self):
        g = self.host.new_game('practice', chapter='2')
        g.act({'type': 'confirm_briefing'})
        r = next(x for x in g.snapshot()['requests'] if x['company'] == 'Sakura Robotics')
        rid = r['id']
        g.act({'type': 'read_request', 'rid': rid})
        g.act({'type': 'propose_alternative', 'rid': rid})
        pending = g.act({'type': 'view_plans', 'rid': rid})['plans']
        self.assertFalse(pending['performance']['allowed'], 'nothing can start while the customer has not answered')
        g.act({'type': 'check_reply', 'rid': rid})
        r = next(x for x in g.snapshot()['requests'] if x['id'] == rid)
        self.assertEqual(r['proposal']['status'], 'rejected')
        return g, rid, r

    def test_original_mode_is_selectable_after_rejection(self):
        g, rid, r = self._rejected()
        rows = {m['key']: m for m in r['modes']}
        self.assertTrue(rows['performance']['agreed'])
        self.assertFalse(rows['economy']['agreed'], 'a rejected alternative is never treated as agreed')
        plans = g.act({'type': 'view_plans', 'rid': rid})['plans']
        self.assertTrue(plans['performance']['allowed'])
        self.assertTrue(plans['performance']['options'])
        out = g.act({'type': 'select_plan', 'rid': rid, 'mode': 'performance', 'index': 0,
                     'slices': plans['performance']['options'][0]})
        self.assertIn('선택', out['info'])
        with self.assertRaises(ActionError):
            g.act({'type': 'select_plan', 'rid': rid, 'mode': 'economy', 'index': 0})

    def test_options_shown_while_pending_are_refused_after_the_answer(self):
        """The UI must re-read: an index chosen from the pending-state view is checked again by the engine."""
        g, rid, _ = self._rejected()
        with self.assertRaises(ActionError):
            g.act({'type': 'select_plan', 'rid': rid, 'mode': 'performance', 'index': 0,
                   'slices': [{'server': 'Z', 'rack': 'Z-01', 'gpu': 1, 'power': 1, 'slots': []}]})


def _start(g, rid, mode='performance', index=0):
    plans = g.act({'type': 'view_plans', 'rid': rid})['plans']
    parts = plans[mode]['options'][index]
    g.act({'type': 'select_plan', 'rid': rid, 'mode': mode, 'index': index, 'slices': parts})
    g.act({'type': 'navigate', 'route': 'hall', 'via': 'test'})
    g.act({'type': 'start_job', 'rid': rid, 'rack': parts[0]['rack']})
    return parts


class FailureReviewTests(unittest.TestCase):
    """P0-2: an expired / late request explains itself from the engine's records."""

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory(prefix='srs3d-review-')
        self.addCleanup(self.temp.cleanup)
        self.host = GameHost(Path(self.temp.name))
        self.addCleanup(self.host.shutdown)

    def test_sakura_expiry_names_the_deadline_the_blocking_job_and_next_checks(self):
        g = self.host.new_game('practice', chapter='2')
        g.act({'type': 'confirm_briefing'})
        reqs = {r['company']: r['id'] for r in g.snapshot()['requests']}
        jp, us = reqs['Sakura Robotics'], reqs['Northstar AI']
        for rid in (jp, us):
            g.act({'type': 'read_request', 'rid': rid})
        _start(g, us, 'performance')
        before = {k: v for k, v in g.snapshot().items() if k != 'journey'}
        self.assertIsNone(next(r for r in before['requests'] if r['id'] == jp)['review'], 'no review while it is open')
        for _ in range(40):
            jr = next(r for r in g.snapshot()['requests'] if r['id'] == jp)
            if jr['stage'] == 'rejected':
                break
            g.act({'type': 'advance_time', 'minutes': 10})
        jr = next(r for r in g.snapshot()['requests'] if r['id'] == jp)
        rv = jr['review']
        self.assertEqual(rv['kind'], 'expired')
        self.assertEqual(rv['level'], 'full', 'chapter 2 is a beginner chapter: the senior explains concretely')
        self.assertIn(jr['terms']['expires'], rv['why'])
        self.assertTrue(any('최종 접수 기한' in p for p in rv['passed']))
        self.assertTrue(any('Northstar AI' in i for i in rv['influences']), rv['influences'])
        self.assertTrue(rv['next'] and rv['timeline'])
        # Reading the review never changes the engine state.
        a = {k: v for k, v in g.snapshot().items() if k != 'journey'}
        b = {k: v for k, v in g.snapshot().items() if k != 'journey'}
        self.assertEqual(a, b)

    def test_idle_expiry_says_servers_were_free_and_names_only_the_fastest_mode(self):
        """Review finding: nothing blocked the request, so no job is blamed; the senior names one (the fastest) mode."""
        g = self.host.new_game('practice', chapter='2')
        g.act({'type': 'confirm_briefing'})
        jp = next(r['id'] for r in g.snapshot()['requests'] if r['company'] == 'Sakura Robotics')
        g.act({'type': 'read_request', 'rid': jp})
        for _ in range(40):
            jr = next(r for r in g.snapshot()['requests'] if r['id'] == jp)
            if jr['stage'] == 'rejected':
                break
            g.act({'type': 'advance_time', 'minutes': 10})
        rv = jr['review']
        self.assertEqual(rv['kind'], 'expired')
        self.assertTrue(any('서버 여유가 있었지만' in i for i in rv['influences']), rv['influences'])
        self.assertFalse(any('자원을 차지한 작업' in i for i in rv['influences']), rv['influences'])
        self.assertFalse(any('열람한 기록이 없습니다' in i for i in rv['influences']), 'the request was read')
        last = next(t for t in rv['next'] if '늦어도' in t)
        self.assertNotIn('·', last.split('기준')[0], last)

    def test_levels_follow_the_coaching_ladder(self):
        from engine import review
        g = self.host.new_game('tutorial')
        self.assertEqual(review.coaching_level(g.session), 'full')
        g = self.host.new_game('free')
        self.assertEqual(review.coaching_level(g.session), 'short')
        self.assertTrue(review.visible(g.session, 'short'))


if __name__ == '__main__':
    unittest.main()
