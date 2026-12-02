<?php

use App\Models\CampusAttendance;
use App\Models\EventWorkspace;
use App\Models\RemovedEventHistory;
use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;

final class RemovedEventHistoryTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    private bool $startedTransaction = false;
    private string $organizer;
    private string $reviewer;
    private string $event;

    protected function setUp(): void
    {
        parent::setUp();
        $config = config('Database');
        if ($config->tests['DBDriver'] !== 'MySQLi') {
            $this->markTestSkipped('Configure database.tests with a separate MySQL database for destructive-workflow tests.');
        }
        $this->assertSame('tests', $config->defaultGroup);
        $this->assertSame('', $config->tests['DBPrefix']);
        $db = db_connect('tests');
        service('migrations', config('Migrations'), $db, false)->setNamespace('App')->latest('tests');
        $db->transBegin();
        $this->startedTransaction = true;

        foreach (['organizer', 'reviewer'] as $role) {
            $db->table('users')->insert([
                'name' => $role, 'email' => $role . '-history@example.test',
                'password_hash' => password_hash('test-password', PASSWORD_DEFAULT),
                'email_verified_at' => gmdate('Y-m-d H:i:s'), 'is_admin' => (int) ($role === 'reviewer'),
                'created_at' => gmdate('Y-m-d H:i:s'),
            ]);
            $this->{$role} = (string) $db->insertID();
        }
        $db->table('events')->insert([
            'organizer_id' => $this->organizer, 'request_key' => 'archive-history-test',
            'title' => 'History test', 'description' => '', 'category' => 'Workshop',
            'date' => date('Y-m-d', strtotime('-1 day')), 'start_time' => '10:00',
            'end_time' => '12:00', 'venue' => 'Room 505', 'attendees' => 1, 'budget_cents' => 100,
            'registration_status' => 'closed', 'archived_at' => gmdate('Y-m-d H:i:s'),
            'created_at' => gmdate('Y-m-d H:i:s'),
        ]);
        $this->event = (string) $db->insertID();
        $db->table('event_registrations')->insert([
            'event_id' => $this->event, 'name' => 'Attendee', 'token' => bin2hex(random_bytes(24)),
            'checked_in_at' => gmdate('Y-m-d H:i:s'), 'check_in_method' => 'search',
        ]);
    }

    protected function tearDown(): void
    {
        if ($this->startedTransaction) {
            db_connect('tests')->transRollback();
        }
        parent::tearDown();
    }

    private function removeAs(string $accountId, string $confirmedTitle = 'History test'): \CodeIgniter\Test\TestResponse
    {
        return $this->withSession(array_merge($_SESSION, ['accountId' => $accountId]))
            ->withBodyFormat('json')
            ->post("workspace/{$this->event}/remove-archived", [
                'confirmedTitle' => $confirmedTitle, csrf_token() => csrf_hash(),
            ]);
    }

    public function testOrganizerRemovalPreservesCampusTotalsAndDisablesWorkspaceAccess(): void
    {
        $db = db_connect('tests');
        $date = date('Y-m-d', strtotime('-1 day'));
        $campus = new CampusAttendance($db);
        $now = new DateTimeImmutable($date . ' 13:00');
        $before = $campus->between($date, $date, $now);
        $this->assertSame(1, $before['registrations']);

        $this->removeAs($this->reviewer)->assertStatus(403);
        $this->removeAs($this->organizer)->assertStatus(200);
        $this->assertNull((new EventWorkspace())->forUser((int) $this->organizer)['events'][0] ?? null);
        $this->assertFalse((new EventWorkspace())->canAccess($this->event, (int) $this->organizer));
        $this->removeAs($this->organizer)->assertStatus(409);

        $after = $campus->between($date, $date, $now);
        $this->assertSame($before['registrations'], $after['registrations']);
        $this->assertSame($before['checkIns'], $after['checkIns']);
        $history = (new RemovedEventHistory($db))->page(1);
        $this->assertSame($this->event, (string) $history['events'][0]['id']);
    }

    public function testActiveEventCannotBeRemovedFromArchive(): void
    {
        $db = db_connect('tests');
        $db->table('events')->where('id', $this->event)->update(['archived_at' => null]);
        $this->removeAs($this->organizer)->assertStatus(409);
        $this->assertNull($db->table('events')->select('removed_at')->where('id', $this->event)
            ->get()->getRowArray()['removed_at']);
    }

    public function testStaleTitleCannotRemoveAnEvent(): void
    {
        $this->removeAs($this->organizer, 'Another event')->assertStatus(409);
        $db = db_connect('tests');
        $this->assertNull($db->table('events')->select('removed_at')->where('id', $this->event)
            ->get()->getRowArray()['removed_at']);
    }

    public function testAdminCannotPurgeBeforeOrganizerRemoval(): void
    {
        $db = db_connect('tests');
        $history = new RemovedEventHistory($db);
        $this->expectException(\DomainException::class);
        $history->purge($this->event, 'History test', (int) $this->reviewer);
    }

    public function testOrganizerCannotPurgeAfterRemovingEvent(): void
    {
        $this->removeAs($this->organizer)->assertStatus(200);
        $history = new RemovedEventHistory(db_connect('tests'));
        $this->expectException(\DomainException::class);
        $history->purge($this->event, 'History test', (int) $this->organizer);
    }

    public function testAdminPurgeCascadesAttendanceAfterOrganizerRemoval(): void
    {
        $db = db_connect('tests');
        $this->removeAs($this->organizer)->assertStatus(200);
        $history = new RemovedEventHistory($db);
        $date = date('Y-m-d', strtotime('-1 day'));
        $now = new DateTimeImmutable($date . ' 13:00');
        $campus = new CampusAttendance($db);
        $this->assertSame(1, $campus->between($date, $date, $now)['registrations']);
        try {
            $history->purge($this->event, 'Wrong title', (int) $this->reviewer);
            $this->fail('A stale title must not delete an event.');
        } catch (\DomainException) {
            $this->assertNotNull($db->table('events')->where('id', $this->event)->get()->getRowArray());
        }
        $history->purge($this->event, 'History test', (int) $this->reviewer);
        $this->assertNull($db->table('events')->where('id', $this->event)->get()->getRowArray());
        $this->assertSame(0, $db->table('event_registrations')->where('event_id', $this->event)->countAllResults());
        $this->assertSame(0, $campus->between($date, $date, $now)['registrations']);
        $this->assertSame(0, $campus->between($date, $date, $now)['checkIns']);
    }
}
