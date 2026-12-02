<?php

use App\Models\EventWorkspace;
use App\Models\LoginLimit;
use CodeIgniter\Test\CIUnitTestCase;
use CodeIgniter\Test\FeatureTestTrait;
use CodeIgniter\Test\TestResponse;

final class EventAttendanceTest extends CIUnitTestCase
{
    use FeatureTestTrait;

    private string $organizer;
    private string $student;
    private string $event;
    private bool $startedTransaction = false;

    protected function setUp(): void
    {
        parent::setUp();
        $config = config('Database');
        if ($config->tests['DBDriver'] !== 'MySQLi') {
            $this->markTestSkipped('Configure database.tests for a separate MySQL database to run workflow tests.');
        }
        $this->assertSame('tests', $config->defaultGroup);
        $this->assertSame('', $config->tests['DBPrefix'], 'App migrations use unprefixed tables.');
        $db = db_connect('tests');
        service('migrations', config('Migrations'), $db, false)->setNamespace('App')->latest('tests');
        $db->transBegin();
        $this->startedTransaction = true;
        foreach (['organizer', 'student'] as $role) {
            $db->table('users')->insert(['name' => $role, 'email' => $role . '@example.test',
                'password_hash' => password_hash('test-password', PASSWORD_DEFAULT),
                'created_at' => gmdate('Y-m-d H:i:s'), 'last_login_at' => gmdate('Y-m-d H:i:s')]);
            $this->{$role} = (string) $db->insertID();
        }
        $db->table('events')->insert(['organizer_id' => $this->organizer, 'request_key' => 'test',
            'title' => 'Campus event', 'category' => 'Other', 'description' => '', 'venue' => 'Hall',
            'date' => date('Y-m-d', strtotime('+2 days')), 'start_time' => '00:00', 'budget_cents' => 100,
            'created_at' => gmdate('Y-m-d H:i:s')]);
        $this->event = (string) $db->insertID();
    }

    protected function tearDown(): void
    {
        if ($this->startedTransaction) {
            db_connect('tests')->transRollback();
        }
        parent::tearDown();
    }

    private function postAs(string $accountId, string $path, array $fields): TestResponse
    {
        $fields[csrf_token()] = csrf_hash();
        return $this->withSession(array_merge($_SESSION, ['accountId' => $accountId]))
            ->withBodyFormat('json')->post($path, $fields);
    }

    public function testUnapprovedEventCannotOpenRegistration(): void
    {
        $this->postAs($this->organizer, "workspace/{$this->event}/registration-status", ['open' => true])
            ->assertStatus(409);
        $event = db_connect()->table('events')->where('id', $this->event)->get()->getRowArray();
        $this->assertSame('private', $event['registration_status']);
    }

    public function testOnlyUnfinishedRequiredTasksBlockOpeningOrReopeningRegistration(): void
    {
        $db = db_connect();
        $db->table('event_reviews')->insert(['event_id' => $this->event, 'status' => 'approved',
            'submitted_at' => gmdate('Y-m-d H:i:s')]);
        $path = "workspace/{$this->event}";
        $taskFields = ['title' => 'Test the projector', 'description' => '', 'dueDate' => '', 'budgetCents' => 0];
        $this->postAs($this->organizer, "{$path}/add-task", $taskFields)->assertStatus(200);
        $required = $this->postAs($this->organizer, "{$path}/add-task",
            array_replace($taskFields, ['title' => 'Confirm venue', 'requiredForRegistration' => true]));
        $required->assertStatus(200);
        $id = json_decode($required->getJSON(), true, flags: JSON_THROW_ON_ERROR)['id'];
        $this->postAs($this->organizer, "{$path}/registration-status", ['open' => true])->assertStatus(409);

        $this->postAs($this->organizer, "{$path}/task-status", ['id' => $id, 'status' => 'Completed'])->assertStatus(200);
        $this->postAs($this->organizer, "{$path}/registration-status", ['open' => true])->assertStatus(200);
        $this->postAs($this->organizer, "{$path}/task-status", ['id' => $id, 'status' => 'Todo'])->assertStatus(200);
        $this->assertSame('open', $db->table('events')->where('id', $this->event)->get()->getRowArray()['registration_status']);

        $this->postAs($this->organizer, "{$path}/registration-status", ['open' => false])->assertStatus(200);
        $this->postAs($this->organizer, "{$path}/registration-status", ['open' => true])->assertStatus(409);
        $this->postAs($this->organizer, "{$path}/edit-task",
            array_replace($taskFields, ['id' => $id, 'title' => 'Confirm venue', 'requiredForRegistration' => false]))->assertStatus(200);
        $this->postAs($this->organizer, "{$path}/registration-status", ['open' => true])->assertStatus(200);
    }

    public function testRepeatedRegistrationCreatesOneRecord(): void
    {
        $db = db_connect();
        $db->table('events')->where('id', $this->event)->update(['registration_status' => 'open']);
        for ($attempt = 0; $attempt < 2; $attempt++) {
            $this->postAs($this->student, "events/{$this->event}/register", [])->assertStatus(303);
        }
        $state = (new EventWorkspace())->forUser((int) $this->organizer);
        $this->assertSame(1, $state['events'][0]['attendance']['registered']);
        $this->assertSame([], $state['registrations']);
    }

    public function testRepeatedCheckInCountsOnceAndPreservesOriginalMethod(): void
    {
        $db = db_connect();
        $db->table('events')->where('id', $this->event)->update([
            'registration_status' => 'closed', 'date' => date('Y-m-d', strtotime('-1 day')), 'auto_archive_exempt' => 1,
        ]);
        $token = bin2hex(random_bytes(24));
        $db->table('event_registrations')->insert(['event_id' => $this->event, 'name' => 'Student', 'token' => $token]);
        $id = (string) $db->insertID();
        $workspace = new EventWorkspace();
        $this->assertSame([$token], array_column($workspace->forUser((int) $this->organizer, $this->event)['registrations'], 'token'));
        $this->assertSame([], $workspace->forUser((int) $this->student, $this->event)['registrations']);
        $path = "workspace/{$this->event}/check-in";
        $lookup = "workspace/{$this->event}/checker/lookup";
        $match = $this->postAs($this->organizer, $lookup, ['token' => $token]);
        $match->assertStatus(200);
        $this->assertFalse(json_decode($match->getJSON(), true)['registration']['checkedIn']);
        $first = $this->postAs($this->organizer, $path, ['id' => $id, 'method' => 'qr']);
        $first->assertStatus(200);
        $payload = json_decode($first->getJSON(), true, flags: JSON_THROW_ON_ERROR);
        $this->assertArrayNotHasKey('state', $payload);
        $this->assertSame(1, $payload['rosterChange']['attendance']['total']);
        $repeat = $this->postAs($this->organizer, $lookup, ['token' => $token]);
        $repeat->assertStatus(200);
        $this->assertTrue(json_decode($repeat->getJSON(), true)['registration']['checkedIn']);
        $this->postAs($this->organizer, $path, ['id' => $id, 'method' => 'search'])->assertStatus(409);
        $counts = $workspace->attendanceTotals([$this->event]);
        $this->assertSame(['registered' => 1, 'total' => 1, 'qr' => 1, 'byName' => 0], $counts[$this->event]);
    }

    public function testLoginCooldownExpiresAndIsSharedAcrossAddresses(): void
    {
        $login = new LoginLimit();
        $email = 'student@example.test';
        for ($i = 0; $i < 6; $i++) {
            $this->assertSame(['user' => null, 'retryAfter' => 0], $login->authenticate($email, 'incorrect', '192.0.2.1'));
        }
        $blocked = $login->authenticate($email, 'test-password', '192.0.2.2');
        $this->assertNull($blocked['user']);
        $this->assertGreaterThan(0, $blocked['retryAfter']);
        db_connect()->table('login_limits')->where('bucket', hash('sha256', 'email:' . $email))->update(['expires_at' => time() - 1]);
        $this->assertSame($this->student, (string) $login->authenticate($email, 'test-password', '192.0.2.2')['user']['id']);
    }

    public function testLoginEndpointLimitsFailuresAcrossDifferentAccountsAtOneIp(): void
    {
        $login = new LoginLimit();
        $ip = service('request')->getIPAddress();
        for ($i = 0; $i < 60; $i++) {
            $this->assertSame(0, $login->authenticate("unknown{$i}@example.test", 'incorrect', $ip)['retryAfter']);
        }
        $result = $this->post('account/login', [
            'email' => 'student@example.test', 'password' => 'test-password', csrf_token() => csrf_hash(),
        ]);
        $result->assertStatus(429);
        $this->assertGreaterThan(0, (int) $result->response()->getHeaderLine('Retry-After'));
    }
}
