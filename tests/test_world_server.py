import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from world_server import WorldStore, make_server


class WorldIntegrationTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.database = Path(self.temp.name) / 'world.sqlite3'
        self.server = make_server('127.0.0.1', 0, self.database)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f'http://127.0.0.1:{self.server.server_port}'

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.temp.cleanup()

    def api(self, path, data=None, token=None, origin=None):
        headers = {'Content-Type': 'application/json'}
        if token:
            headers['Authorization'] = 'Bearer ' + token
        if origin:
            headers['Origin'] = origin
        request = Request(self.base + path, data=json.dumps(data).encode() if data is not None else None, headers=headers)
        try:
            with urlopen(request, timeout=3) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            with error:
                return error.code, json.load(error)

    def room(self):
        return self.api('/api/rooms', {})[1]['room']

    def player(self, room, name='小鱼'):
        return self.api(f'/api/rooms/{room}/players', {'name': name})[1]

    def test_two_players_stream_duplicates_upgrade_and_persistence(self):
        room = self.room()
        first, second = self.player(room), self.player(room, '小海')
        path = f'/api/rooms/{room}/factories'
        payload = {'id': 'factory-player-one', 'stage': 1}
        status, result = self.api(path, payload, first['token'])
        self.assertEqual(status, 200)
        self.assertTrue(result['created'])
        self.assertFalse(self.api(path, payload, first['token'])[1]['created'])
        self.api(path, {'id': 'factory-player-two', 'stage': 1}, second['token'])
        self.api(path, {**payload, 'stage': 3}, first['token'])
        self.api(path, payload, first['token'])  # Late retry must not downgrade it.
        snapshot = self.api(f'/api/rooms/{room}/snapshot')[1]
        self.assertEqual(len(snapshot['factories']), 2)
        self.assertEqual(snapshot['factories'][0]['type'], 'computer')
        events = self.server.store.events(room, 0)
        self.assertEqual([event['kind'] for event in events], ['factory_created', 'factory_created', 'factory_updated'])
        with urlopen(f'{self.base}/api/rooms/{room}/events?after={events[1]["id"]}', timeout=3) as stream:
            self.assertIn(b'retry:', stream.readline())
            stream.readline()
            self.assertEqual(stream.readline().decode().strip(), f'id: {events[2]["id"]}')
            self.assertEqual(stream.readline().decode().strip(), 'event: factory_updated')
        reloaded = WorldStore(self.database)
        self.assertEqual(reloaded.snapshot(room)['factories'], snapshot['factories'])

    def test_rooms_are_isolated_and_players_cannot_overwrite_each_other(self):
        room, other_room = self.room(), self.room()
        first, second = self.player(room), self.player(room)
        path = f'/api/rooms/{room}/factories'
        payload = {'id': 'factory-owned-test', 'stage': 1}
        self.assertEqual(self.api(path, payload)[0], 401)
        self.assertEqual(self.api(path, payload, first['token'])[0], 200)
        self.assertEqual(self.api(path, {**payload, 'stage': 2}, second['token'])[0], 403)
        self.assertEqual(self.api(f'/api/rooms/{other_room}/snapshot')[1]['factories'], [])
        self.assertEqual(self.api(f'/api/rooms/{other_room}/factories', payload, first['token'])[0], 401)

    def test_validation_and_private_files(self):
        room = self.room()
        self.assertEqual(self.api(f'/api/rooms/{room}/players', {'name': ''})[0], 400)
        player = self.player(room)
        path = f'/api/rooms/{room}/factories'
        for stage in [0, 4, True, '1', None]:
            self.assertEqual(self.api(path, {'id': 'factory-valid-test', 'stage': stage}, player['token'])[0], 400)
        self.assertEqual(self.api('/api/rooms', {}, origin='https://unrelated.example')[0], 403)
        self.assertEqual(self.api('/api/rooms/AAAAAA/snapshot')[0], 404)
        with self.assertRaises(HTTPError) as error:
            urlopen(self.base + '/runtime/factory-world.sqlite3')
        self.assertEqual(error.exception.code, 403)


if __name__ == '__main__':
    unittest.main()
