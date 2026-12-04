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

