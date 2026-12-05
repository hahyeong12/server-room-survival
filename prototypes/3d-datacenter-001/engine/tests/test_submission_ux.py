"""Issue #12: guide catches up to real operations without loosening evidence/consent rules."""
from engine.tests.test_adapter import Base, play_tutorial_until


class TutorialOrderTests(Base):
    def test_work_completed_before_origin_does_not_require_another_allocation(self):
        g = self.host.new_game('tutorial')
        rid = play_tutorial_until(self, g, stop='world')
        for a in [dict(type='read_request', rid=rid), dict(type='view_plans', rid=rid),
                  dict(type='select_plan', rid=rid, mode='performance', index=1),
                  dict(type='navigate', route='hall')]:
            self.assertTrue(self.act(g, **a)['ok'])
        rack = g.journey.selection(rid)['slices'][0]['rack']
        self.act(g, type='inspect_rack', rack=rack)
        self.assertTrue(self.act(g, type='start_job', rid=rid, rack=rack)['ok'])
        self.act(g, type='advance_time', minutes=10)
        f = g.journey.data['fault']
        self.act(g, type='diagnose', rid=rid)
        self.act(g, type='begin_repair', rid=rid, server=f['server'])
        self.act(g, type='advance_time', minutes=60)
        self.act(g, type='verify', rid=rid, rack=f['rack'])
        self.assertEqual(g.snapshot()['requests'][0]['stage'], 'done')
        self.assertEqual(g.snapshot()['datacenter']['gpuUsed'], 0)
        self.act(g, type='navigate', route='world')
        self.act(g, type='select_country', id='SG')
        self.assertEqual(self.current(g), 'report')
        self.act(g, type='report', rid=rid)
        self.assertTrue(g.snapshot()['journey']['completed'])

    def _finish_job_first(self, g, rid):
        """Real out-of-order play: the customer job is done (allocation, fault, repair, verify) before the origin step."""
        for a in [dict(type='read_request', rid=rid), dict(type='view_plans', rid=rid),
                  dict(type='select_plan', rid=rid, mode='performance', index=1), dict(type='navigate', route='hall')]:
            self.assertTrue(self.act(g, **a)['ok'])
        rack = g.journey.selection(rid)['slices'][0]['rack']
        self.act(g, type='inspect_rack', rack=rack)
        self.assertTrue(self.act(g, type='start_job', rid=rid, rack=rack)['ok'])
        self.act(g, type='advance_time', minutes=10)
        f = g.journey.data['fault']
        self.act(g, type='diagnose', rid=rid)
        self.act(g, type='begin_repair', rid=rid, server=f['server'])
        self.act(g, type='advance_time', minutes=60)
        self.act(g, type='verify', rid=rid, rack=f['rack'])
        self.assertEqual(g.snapshot()['requests'][0]['stage'], 'done')

    def test_finished_request_origin_guide_names_the_real_country_and_is_not_a_misclick(self):
        g = self.host.new_game('tutorial')
        rid = play_tutorial_until(self, g, stop='world')
        self._finish_job_first(g, rid)
        j = g.snapshot()['journey']
        self.assertEqual(j['current']['id'], 'world')
        self.assertIn('이미 정상 완료', j['current']['what'])
        self.assertTrue(j['request']['closed'] and j['request']['finished'])
        self.act(g, type='navigate', route='world')
        snap = g.snapshot()
        j = snap['journey']
        self.assertEqual(snap['world']['paths'], [], 'a finished request is never re-lit')
        self.assertEqual(j['current']['id'], 'origin')
        self.assertEqual(j['current']['target'], {'kind': 'world-origin', 'code': 'SG'})
        self.assertIn('싱가포르(SG)를', j['current']['what'])
        self.assertNotIn('빛나는 경로', j['current']['what'])
        self.assertEqual(j['remaining'], ['요청 출처 찾기', '결과 보고 확인'])
        before = j['misclicks']
        r = self.act(g, type='select_country', id='JP')
        self.assertIn('도착한 요청이 없습니다', r['hint'])
        self.assertEqual(g.snapshot()['journey']['misclicks'], before + 1, 'a wrong country is still a misclick')
        self.assertEqual(self.current(g), 'origin', 'a wrong country does not complete the step')
        r = self.act(g, type='select_country', id='SG')
        self.assertTrue(r['ok'])
        self.assertNotIn('hint', r)
        self.assertIn('출발 국가', r['info'])
        self.assertEqual(g.snapshot()['journey']['misclicks'], before + 1, 'the real origin is not a misclick')
        self.assertEqual(self.current(g), 'report')

    def test_reported_job_then_origin_completes_the_tutorial_like_a_real_save(self):
        g = self.host.new_game('tutorial')
        rid = play_tutorial_until(self, g, stop='world')
        self._finish_job_first(g, rid)
        self.act(g, type='report', rid=rid)
        before = {k: g.snapshot()[k] for k in ('requests', 'datacenter', 'servers', 'clock')}
        self.act(g, type='navigate', route='world')
        j = g.snapshot()['journey']
        self.assertEqual(j['remaining'], ['요청 출처 찾기'])
        self.assertIn('마지막으로', j['current']['what'])
        gid = g.id
        self.host.close(gid)
        g = self.host.get(gid)   # resume the existing save: the guide still names the origin
        self.assertEqual(g.snapshot()['journey']['current']['target'], {'kind': 'world-origin', 'code': 'SG'})
        self.act(g, type='select_country', id='SG')
        snap = g.snapshot()
        self.assertTrue(snap['journey']['completed'])
        for k, v in before.items():
            self.assertEqual(snap[k], v, f'{k} unchanged by the guide')

    def test_old_v1_sidecar_catches_up_on_resume_without_rewriting_engine(self):
        g = self.host.new_game('tutorial')
        rid = play_tutorial_until(self, g)
        # Reproduce the old evaluator's stuck sidecar with the actual engine/history left intact.
        kept = ('briefing', 'campus-info', 'enter', 'back', 'world', 'origin', 'read')
        g.journey.data['done'] = {k: v for k, v in g.journey.data['done'].items() if k in kept}
        g.journey.save()
        gid = g.id
        before = g.snapshot()
        self.host.close(gid)
        loaded = self.host.get(gid)
        after = loaded.snapshot()
        self.assertTrue(after['journey']['completed'])
        for key in ('requests', 'clock', 'datacenter', 'servers'):
            self.assertEqual(before[key], after[key])

    def test_pre_fault_verify_does_not_count_after_recovery(self):
        g = self.host.new_game('tutorial')
        rid = play_tutorial_until(self, g, stop='time')
        rack = g.journey.selection(rid)['slices'][0]['rack']
        self.act(g, type='verify', rid=rid, rack=rack)
        self.act(g, type='advance_time', minutes=10)
        f = g.journey.data['fault']
        self.act(g, type='diagnose', rid=rid)
        self.act(g, type='begin_repair', rid=rid, server=f['server'])
        self.act(g, type='advance_time', minutes=60)
        self.assertEqual(self.current(g), 'verify')

